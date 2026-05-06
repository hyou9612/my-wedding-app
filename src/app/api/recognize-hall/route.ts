import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']

function normalizeImageType(
  type: string,
): 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' {
  if (type === 'image/jpg') return 'image/jpeg'
  return type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
}

const PROMPT = `이 문서는 웨딩홀 또는 예식장 계약서입니다.

다음 우선순위로 웨딩홀/예식장 이름을 찾아 정확하게 추출하세요:
1. "예식장명", "웨딩홀명", "행사장명", "계약 장소" 등 명시적 항목
2. 상호명, 업체명으로 기재된 웨딩홀/예식장 이름
3. 호텔명 + 연회장명 (예: "롯데호텔 서울 크리스탈볼룸")

추출한 이름은 문서에 적힌 그대로 반환하세요. 축약하거나 변형하지 마세요.

반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 절대 포함하지 마세요:
{"hallName": "정확한 웨딩홀 이름"}

찾을 수 없는 경우:
{"hallName": null}`

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return Response.json({ error: 'No file provided' }, { status: 400 })
    }

    const isPdf = file.type === 'application/pdf'
    const isImage = ACCEPTED_IMAGE_TYPES.includes(file.type)

    if (!isPdf && !isImage) {
      return Response.json({ error: 'Unsupported file type' }, { status: 400 })
    }

    if (file.size > 20 * 1024 * 1024) {
      return Response.json({ error: 'File too large (max 20MB)' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const base64 = Buffer.from(bytes).toString('base64')

    let responseText: string

    if (isPdf) {
      const response = await client.beta.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 256,
        betas: ['pdfs-2024-09-25'],
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'document',
                source: {
                  type: 'base64',
                  media_type: 'application/pdf',
                  data: base64,
                },
              },
              { type: 'text', text: PROMPT },
            ],
          },
        ],
      })
      responseText =
        response.content[0].type === 'text' ? response.content[0].text.trim() : ''
    } else {
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 256,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: normalizeImageType(file.type),
                  data: base64,
                },
              },
              { type: 'text', text: PROMPT },
            ],
          },
        ],
      })
      responseText =
        response.content[0].type === 'text' ? response.content[0].text.trim() : ''
    }

    // JSON 파싱 — 응답에 다른 텍스트가 섞여도 안전하게 추출
    const jsonMatch = responseText.match(/\{[^}]+\}/)
    if (!jsonMatch) {
      return Response.json({ hallName: null })
    }

    const parsed = JSON.parse(jsonMatch[0]) as { hallName: string | null }
    return Response.json({ hallName: parsed.hallName ?? null })
  } catch (err) {
    console.error('[recognize-hall]', err)
    return Response.json({ error: 'Recognition failed' }, { status: 500 })
  }
}
