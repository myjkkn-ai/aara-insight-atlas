export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_business_messages: {
        Row: {
          business_id: string
          content: string
          created_at: string
          id: string
          owner_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          content: string
          created_at?: string
          id?: string
          owner_id: string
          role: string
        }
        Update: {
          business_id?: string
          content?: string
          created_at?: string
          id?: string
          owner_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_business_messages_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_expenses: {
        Row: {
          amount: number
          business_id: string
          category: string
          created_at: string
          id: string
          notes: string | null
          occurred_on: string
          owner_id: string
          product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          category: string
          created_at?: string
          id?: string
          notes?: string | null
          occurred_on?: string
          owner_id: string
          product_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          business_id?: string
          category?: string
          created_at?: string
          id?: string
          notes?: string | null
          occurred_on?: string
          owner_id?: string
          product_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_expenses_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_expenses_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      business_growth_tasks: {
        Row: {
          business_id: string
          completed_at: string | null
          created_at: string
          detail: string | null
          due_date: string | null
          horizon_days: number
          id: string
          is_completed: boolean
          owner_id: string
          target: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_date?: string | null
          horizon_days: number
          id?: string
          is_completed?: boolean
          owner_id: string
          target?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          completed_at?: string | null
          created_at?: string
          detail?: string | null
          due_date?: string | null
          horizon_days?: number
          id?: string
          is_completed?: boolean
          owner_id?: string
          target?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_growth_tasks_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_marketing_drafts: {
        Row: {
          business_id: string
          content: string
          created_at: string
          format: string
          generated_with_ai: boolean
          id: string
          owner_id: string
          product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          content: string
          created_at?: string
          format: string
          generated_with_ai?: boolean
          id?: string
          owner_id: string
          product_id?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          content?: string
          created_at?: string
          format?: string
          generated_with_ai?: boolean
          id?: string
          owner_id?: string
          product_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_marketing_drafts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_marketing_drafts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      business_notifications: {
        Row: {
          business_id: string
          created_at: string
          detail: string
          id: string
          is_read: boolean
          owner_id: string
          product_id: string | null
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          detail: string
          id?: string
          is_read?: boolean
          owner_id: string
          product_id?: string | null
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          business_id?: string
          created_at?: string
          detail?: string
          id?: string
          is_read?: boolean
          owner_id?: string
          product_id?: string | null
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_notifications_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_notifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          address: string | null
          alternative_phone: string | null
          category: string
          contact_email: string | null
          created_at: string
          custom_category: string | null
          description: string | null
          district: string | null
          employee_count: number
          id: string
          instagram_url: string | null
          location: string | null
          logo_path: string | null
          name: string
          owner_designation: string
          owner_email: string | null
          owner_full_name: string | null
          owner_id: string
          owner_phone: string | null
          pincode: string | null
          registration_status: string
          shop_code: string | null
          shop_phone: string | null
          shop_slug: string | null
          social_media_url: string | null
          stage: string | null
          state: string | null
          target_audience: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alternative_phone?: string | null
          category: string
          contact_email?: string | null
          created_at?: string
          custom_category?: string | null
          description?: string | null
          district?: string | null
          employee_count?: number
          id?: string
          instagram_url?: string | null
          location?: string | null
          logo_path?: string | null
          name: string
          owner_designation?: string
          owner_email?: string | null
          owner_full_name?: string | null
          owner_id: string
          owner_phone?: string | null
          pincode?: string | null
          registration_status?: string
          shop_code?: string | null
          shop_phone?: string | null
          shop_slug?: string | null
          social_media_url?: string | null
          stage?: string | null
          state?: string | null
          target_audience?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          alternative_phone?: string | null
          category?: string
          contact_email?: string | null
          created_at?: string
          custom_category?: string | null
          description?: string | null
          district?: string | null
          employee_count?: number
          id?: string
          instagram_url?: string | null
          location?: string | null
          logo_path?: string | null
          name?: string
          owner_designation?: string
          owner_email?: string | null
          owner_full_name?: string | null
          owner_id?: string
          owner_phone?: string | null
          pincode?: string | null
          registration_status?: string
          shop_code?: string | null
          shop_phone?: string | null
          shop_slug?: string | null
          social_media_url?: string | null
          stage?: string | null
          state?: string | null
          target_audience?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      campaign_responses: {
        Row: {
          campaign_id: string
          id: string
          participant_id: string
          source: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          participant_id: string
          source?: string
          submitted_at?: string
        }
        Update: {
          campaign_id?: string
          id?: string
          participant_id?: string
          source?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_responses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          closing_date: string | null
          created_at: string
          id: string
          introduction: string | null
          objectives: string[]
          owner_id: string
          product_id: string
          share_code: string
          status: Database["public"]["Enums"]["campaign_status"]
          target_group: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closing_date?: string | null
          created_at?: string
          id?: string
          introduction?: string | null
          objectives?: string[]
          owner_id: string
          product_id: string
          share_code?: string
          status?: Database["public"]["Enums"]["campaign_status"]
          target_group?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          closing_date?: string | null
          created_at?: string
          id?: string
          introduction?: string | null
          objectives?: string[]
          owner_id?: string
          product_id?: string
          share_code?: string
          status?: Database["public"]["Enums"]["campaign_status"]
          target_group?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_cart_items: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          product_id: string
          quantity: number
          updated_at: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          product_id: string
          quantity?: number
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          product_id?: string
          quantity?: number
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          unit_price: number
          variant_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          unit_price: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          product_name?: string
          quantity?: number
          unit_price?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "customer_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_orders: {
        Row: {
          created_at: string
          customer_id: string
          customer_name: string | null
          entrepreneur_status: string
          id: string
          status: string
          subtotal: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          customer_name?: string | null
          entrepreneur_status?: string
          id?: string
          status?: string
          subtotal?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          customer_name?: string | null
          entrepreneur_status?: string
          id?: string
          status?: string
          subtotal?: number
          updated_at?: string
        }
        Relationships: []
      }
      customer_wishlists: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          product_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          owner_id: string
          product_id: string
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          owner_id: string
          product_id: string
          sort_order?: number
          storage_path: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          owner_id?: string
          product_id?: string
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          inventory_quantity: number
          name: string
          owner_id: string
          price_adjustment: number
          product_id: string
          sku: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inventory_quantity?: number
          name: string
          owner_id: string
          price_adjustment?: number
          product_id: string
          sku?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          inventory_quantity?: number
          name?: string
          owner_id?: string
          price_adjustment?: number
          product_id?: string
          sku?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_versions: {
        Row: {
          change_notes: string
          created_at: string
          decision_label: string | null
          id: string
          owner_id: string
          product_id: string
          version_label: string
        }
        ComputedFields: never
        Insert: {
          change_notes: string
          created_at?: string
          decision_label?: string | null
          id?: string
          owner_id: string
          product_id: string
          version_label: string
        }
        Update: {
          change_notes?: string
          created_at?: string
          decision_label?: string | null
          id?: string
          owner_id?: string
          product_id?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_versions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_views: {
        Row: {
          business_id: string
          id: string
          product_id: string
          view_date: string
          viewed_at: string
          visitor_key: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          product_id: string
          view_date?: string
          viewed_at?: string
          visitor_key: string
        }
        Update: {
          business_id?: string
          id?: string
          product_id?: string
          view_date?: string
          viewed_at?: string
          visitor_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_views_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_views_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          availability_status: string
          business_id: string
          category: string
          created_at: string
          description: string | null
          development_stage: string | null
          expected_price: number | null
          features: string[]
          id: string
          inventory_quantity: number
          listing_status: string
          low_stock_threshold: number
          materials: string | null
          name: string
          owner_id: string
          research_objective: string | null
          sku: string | null
          target_customer: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_status?: string
          business_id: string
          category: string
          created_at?: string
          description?: string | null
          development_stage?: string | null
          expected_price?: number | null
          features?: string[]
          id?: string
          inventory_quantity?: number
          listing_status?: string
          low_stock_threshold?: number
          materials?: string | null
          name: string
          owner_id: string
          research_objective?: string | null
          sku?: string | null
          target_customer?: string | null
          updated_at?: string
        }
        Update: {
          availability_status?: string
          business_id?: string
          category?: string
          created_at?: string
          description?: string | null
          development_stage?: string | null
          expected_price?: number | null
          features?: string[]
          id?: string
          inventory_quantity?: number
          listing_status?: string
          low_stock_threshold?: number
          materials?: string | null
          name?: string
          owner_id?: string
          research_objective?: string | null
          sku?: string | null
          target_customer?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"] | null
          created_at: string
          customer_preferences: NonNullable<Json>
          full_name: string | null
          id: string
          interests: string[]
          preferred_language: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"] | null
          created_at?: string
          customer_preferences?: NonNullable<Json>
          full_name?: string | null
          id: string
          interests?: string[]
          preferred_language?: string
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"] | null
          created_at?: string
          customer_preferences?: NonNullable<Json>
          full_name?: string | null
          id?: string
          interests?: string[]
          preferred_language?: string
          updated_at?: string
        }
        Relationships: []
      }
      public_shop_profiles: {
        Row: {
          business_id: string
          custom_category: string | null
          district: string | null
          location: string | null
          public_contact_email: string | null
          public_shop_phone: string | null
          registration_status: string
          shop_category: string
          shop_code: string
          shop_description: string | null
          shop_logo_path: string | null
          shop_name: string
          shop_slug: string
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          custom_category?: string | null
          district?: string | null
          location?: string | null
          public_contact_email?: string | null
          public_shop_phone?: string | null
          registration_status?: string
          shop_category: string
          shop_code: string
          shop_description?: string | null
          shop_logo_path?: string | null
          shop_name: string
          shop_slug: string
          state?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          custom_category?: string | null
          district?: string | null
          location?: string | null
          public_contact_email?: string | null
          public_shop_phone?: string | null
          registration_status?: string
          shop_category?: string
          shop_code?: string
          shop_description?: string | null
          shop_logo_path?: string | null
          shop_name?: string
          shop_slug?: string
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_shop_profiles_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      research_options: {
        Row: {
          id: string
          label: string
          owner_id: string
          question_id: string
          sort_order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          owner_id: string
          question_id: string
          sort_order?: number
          value: string
        }
        Update: {
          id?: string
          label?: string
          owner_id?: string
          question_id?: string
          sort_order?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "research_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      research_questions: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          is_required: boolean
          owner_id: string
          prompt: string
          sort_order: number
          type: Database["public"]["Enums"]["question_type"]
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          is_required?: boolean
          owner_id: string
          prompt: string
          sort_order?: number
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          is_required?: boolean
          owner_id?: string
          prompt?: string
          sort_order?: number
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "research_questions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      research_reports: {
        Row: {
          campaign_id: string
          created_at: string
          findings: NonNullable<Json>
          id: string
          owner_id: string
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          findings?: NonNullable<Json>
          id?: string
          owner_id: string
          summary?: string | null
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          findings?: NonNullable<Json>
          id?: string
          owner_id?: string
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_reports_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      response_answers: {
        Row: {
          answer_text: string | null
          answer_values: string[]
          created_at: string
          id: string
          question_id: string
          rating: number | null
          response_id: string
        }
        ComputedFields: never
        Insert: {
          answer_text?: string | null
          answer_values?: string[]
          created_at?: string
          id?: string
          question_id: string
          rating?: number | null
          response_id: string
        }
        Update: {
          answer_text?: string | null
          answer_values?: string[]
          created_at?: string
          id?: string
          question_id?: string
          rating?: number | null
          response_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "response_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "research_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "response_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "campaign_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_employees: {
        Row: {
          created_at: string
          designation: string
          employee_email: string | null
          employee_name: string
          employee_phone: string | null
          id: string
          owner_id: string
          referral_code: string
          shop_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          designation: string
          employee_email?: string | null
          employee_name: string
          employee_phone?: string | null
          id?: string
          owner_id: string
          referral_code?: string
          shop_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          designation?: string
          employee_email?: string | null
          employee_name?: string
          employee_phone?: string | null
          id?: string
          owner_id?: string
          referral_code?: string
          shop_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_employees_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_visits: {
        Row: {
          business_id: string
          id: string
          viewed_at: string
          visit_date: string
          visitor_key: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          viewed_at?: string
          visit_date?: string
          visitor_key: string
        }
        Update: {
          business_id?: string
          id?: string
          viewed_at?: string
          visit_date?: string
          visitor_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_visits_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      virtual_previews: {
        Row: {
          completed_at: string | null
          created_at: string
          customer_id: string
          error_message: string | null
          id: string
          preview_image_path: string | null
          product_id: string
          source_image_path: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          customer_id: string
          error_message?: string | null
          id?: string
          preview_image_path?: string | null
          product_id: string
          source_image_path: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          customer_id?: string
          error_message?: string | null
          id?: string
          preview_image_path?: string | null
          product_id?: string
          source_image_path?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "virtual_previews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      entrepreneur_owns_order: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      entrepreneur_owns_product: {
        Args: { p_product_id: string }
        Returns: boolean
      }
      get_business_intelligence: { Args: { p_days?: number }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      meyora_shop_slug: { Args: { value: string }; Returns: string }
      update_entrepreneur_order_status: {
        Args: { p_order_id: string; p_status: string }
        Returns: undefined
      }
    }
    Enums: {
      account_type: "entrepreneur" | "customer"
      app_role: "admin" | "user" | "entrepreneur" | "customer"
      campaign_status: "draft" | "published" | "closed"
      question_type:
        | "single_choice"
        | "multiple_choice"
        | "rating"
        | "price_range"
        | "short_text"
        | "long_text"
        | "image_preference"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["entrepreneur", "customer"],
      app_role: ["admin", "user", "entrepreneur", "customer"],
      campaign_status: ["draft", "published", "closed"],
      question_type: [
        "single_choice",
        "multiple_choice",
        "rating",
        "price_range",
        "short_text",
        "long_text",
        "image_preference",
      ],
    },
  },
} as const
