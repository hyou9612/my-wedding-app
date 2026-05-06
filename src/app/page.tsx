import HomeClient from '@/components/home/HomeClient'
import { getFreelancerList } from '@/app/mypage/actions'

export default async function Home() {
  const dbFreelancers = await getFreelancerList().catch(() => [])
  return <HomeClient dbFreelancers={dbFreelancers} />
}
