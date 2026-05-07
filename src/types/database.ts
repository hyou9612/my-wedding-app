export type ServiceCategory =
  | 'hair_styling'
  | 'mobile_hair_makeup'
  | 'bouquet'
  | 'iphone_snap'
  | 'wedding_snap'
  | 'wedding_dvd'
  | 'video_production'
  | 'propose'

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rejected'

export type UserRole = 'couple' | 'freelancer'
export type UserType = 'couple' | 'vendor'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Relationships: []
        Row: {
          id: string
          email: string
          name: string
          role: UserRole
          phone: string | null
          avatar_url: string | null
          badge: string | null
          d_day: number | null
          bio: string | null
          user_type: UserType | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name: string
          role: UserRole
          phone?: string | null
          avatar_url?: string | null
          badge?: string | null
          d_day?: number | null
          bio?: string | null
          user_type?: UserType | null
        }
        Update: {
          email?: string
          name?: string
          role?: UserRole
          phone?: string | null
          avatar_url?: string | null
          badge?: string | null
          d_day?: number | null
          bio?: string | null
          user_type?: UserType | null
        }
      }
      freelancers: {
        Relationships: []
        Row: {
          id: string
          profile_id: string
          category: ServiceCategory
          categories: string[] | null
          available_dates: string[] | null
          bio: string | null
          location: string | null
          price_range_min: number | null
          price_range_max: number | null
          rating: number
          review_count: number
          is_available: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          category: ServiceCategory
          categories?: string[] | null
          available_dates?: string[] | null
          bio?: string | null
          location?: string | null
          price_range_min?: number | null
          price_range_max?: number | null
          is_available?: boolean
        }
        Update: {
          category?: ServiceCategory
          categories?: string[] | null
          available_dates?: string[] | null
          bio?: string | null
          location?: string | null
          price_range_min?: number | null
          price_range_max?: number | null
          is_available?: boolean
        }
      }
      products: {
        Relationships: []
        Row: {
          id: string
          freelancer_id: string
          category: string | null
          name: string
          price: number
          description: string | null
          discount_type: 'none' | 'percent' | 'coupon'
          discount_value: string | null
          location: string | null
          available_dates: string[] | null
          max_per_day: number
          is_active: boolean
          order_index: number
          created_at: string
        }
        Insert: {
          id?: string
          freelancer_id: string
          category?: string | null
          name: string
          price: number
          description?: string | null
          discount_type?: 'none' | 'percent' | 'coupon'
          discount_value?: string | null
          location?: string | null
          available_dates?: string[] | null
          max_per_day?: number
          is_active?: boolean
          order_index?: number
        }
        Update: {
          category?: string | null
          name?: string
          price?: number
          description?: string | null
          discount_type?: 'none' | 'percent' | 'coupon'
          discount_value?: string | null
          location?: string | null
          available_dates?: string[] | null
          max_per_day?: number
          is_active?: boolean
          order_index?: number
        }
      }
      portfolio_items: {
        Relationships: []
        Row: {
          id: string
          freelancer_id: string
          image_url: string
          caption: string | null
          order_index: number
          created_at: string
        }
        Insert: {
          id?: string
          freelancer_id: string
          image_url: string
          caption?: string | null
          order_index?: number
        }
        Update: {
          image_url?: string
          caption?: string | null
          order_index?: number
        }
      }
      bookings: {
        Relationships: []
        Row: {
          id: string
          couple_id: string
          freelancer_id: string
          product_id: string | null
          service_date: string
          time_note: string | null
          coupon_code: string | null
          message: string | null
          status: BookingStatus
          reject_reason: string | null
          price: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          freelancer_id: string
          product_id?: string | null
          service_date: string
          time_note?: string | null
          coupon_code?: string | null
          message?: string | null
          price?: number | null
        }
        Update: {
          service_date?: string
          time_note?: string | null
          coupon_code?: string | null
          message?: string | null
          status?: BookingStatus
          reject_reason?: string | null
          price?: number | null
        }
      }
      reviews: {
        Relationships: []
        Row: {
          id: string
          booking_id: string
          couple_id: string
          freelancer_id: string
          rating: number
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          booking_id: string
          couple_id: string
          freelancer_id: string
          rating: number
          comment?: string | null
        }
        Update: {
          rating?: number
          comment?: string | null
        }
      }
      chat_messages: {
        Relationships: []
        Row: {
          id: string
          hall_id: string
          user_id: string
          text: string | null
          image_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          hall_id: string
          user_id: string
          text?: string | null
          image_url?: string | null
        }
        Update: {
          text?: string | null
          image_url?: string | null
        }
      }
      chat_threads: {
        Relationships: []
        Row: {
          id: string
          couple_id: string
          freelancer_id: string
          product_id: string | null
          booking_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          couple_id: string
          freelancer_id: string
          product_id?: string | null
          booking_id?: string | null
        }
        Update: {
          product_id?: string | null
          booking_id?: string | null
        }
      }
      direct_messages: {
        Relationships: []
        Row: {
          id: string
          thread_id: string
          sender_id: string
          text: string
          is_system: boolean
          created_at: string
        }
        Insert: {
          id?: string
          thread_id: string
          sender_id: string
          text: string
          is_system?: boolean
        }
        Update: {
          text?: string
        }
      }
      notifications: {
        Relationships: []
        Row: {
          id: string
          user_id: string
          type: string
          content: string
          booking_id: string | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          content: string
          booking_id?: string | null
          is_read?: boolean
        }
        Update: {
          is_read?: boolean
        }
      }
      posts: {
        Relationships: []
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          category: string
          district: string | null
          photos: string[]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          category?: string
          district?: string | null
          photos?: string[]
        }
        Update: {
          title?: string
          content?: string
          category?: string
          district?: string | null
          photos?: string[]
          updated_at?: string
        }
      }
      comments: {
        Relationships: []
        Row: {
          id: string
          post_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          content: string
        }
        Update: {
          content?: string
        }
      }
      post_likes: {
        Relationships: []
        Row: {
          id: string
          post_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
        }
        Update: Record<string, never>
      }
      favorites: {
        Relationships: []
        Row: {
          id: string
          user_id: string
          freelancer_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          freelancer_id: string
        }
        Update: Record<string, never>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}
