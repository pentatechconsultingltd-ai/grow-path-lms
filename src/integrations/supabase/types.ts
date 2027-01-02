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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          audience_type: string
          created_at: string
          created_by: string | null
          id: string
          message: string
          recipient_count: number
          target_role: Database["public"]["Enums"]["app_role"] | null
          target_tenant_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience_type: string
          created_at?: string
          created_by?: string | null
          id?: string
          message: string
          recipient_count?: number
          target_role?: Database["public"]["Enums"]["app_role"] | null
          target_tenant_id?: string | null
          title: string
        }
        Update: {
          audience_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          message?: string
          recipient_count?: number
          target_role?: Database["public"]["Enums"]["app_role"] | null
          target_tenant_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_target_tenant_id_fkey"
            columns: ["target_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      attachment_applications: {
        Row: {
          attachment_letter_path: string | null
          created_at: string
          current_year: string | null
          cv_path: string | null
          degree_course: string | null
          duration: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_relation: string | null
          faculty: string | null
          field_of_interest: string | null
          full_name: string | null
          gpa: string | null
          id: string
          phone: string | null
          preferred_start_date: string | null
          status: string
          submitted_at: string | null
          university_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_letter_path?: string | null
          created_at?: string
          current_year?: string | null
          cv_path?: string | null
          degree_course?: string | null
          duration?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_relation?: string | null
          faculty?: string | null
          field_of_interest?: string | null
          full_name?: string | null
          gpa?: string | null
          id?: string
          phone?: string | null
          preferred_start_date?: string | null
          status?: string
          submitted_at?: string | null
          university_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attachment_letter_path?: string | null
          created_at?: string
          current_year?: string | null
          cv_path?: string | null
          degree_course?: string | null
          duration?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_relation?: string | null
          faculty?: string | null
          field_of_interest?: string | null
          full_name?: string | null
          gpa?: string | null
          id?: string
          phone?: string | null
          preferred_start_date?: string | null
          status?: string
          submitted_at?: string | null
          university_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target_id: string | null
          target_label: string | null
          target_type: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_label?: string | null
          target_type?: string | null
          tenant_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_label?: string | null
          target_type?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      business_plans: {
        Row: {
          audience: string
          created_at: string
          cta_label: string
          cta_to: string
          features: string[]
          id: string
          is_active: boolean
          is_recommended: boolean
          name: string
          price_label: string
          price_suffix: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          created_at?: string
          cta_label?: string
          cta_to?: string
          features?: string[]
          id?: string
          is_active?: boolean
          is_recommended?: boolean
          name: string
          price_label: string
          price_suffix?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          audience?: string
          created_at?: string
          cta_label?: string
          cta_to?: string
          features?: string[]
          id?: string
          is_active?: boolean
          is_recommended?: boolean
          name?: string
          price_label?: string
          price_suffix?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          course_id: string
          id: string
          issued_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          id?: string
          issued_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          id?: string
          issued_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      cohort_courses: {
        Row: {
          cohort_id: string
          course_id: string
          created_at: string
          deadline: string | null
          id: string
          is_mandatory: boolean
        }
        ComputedFields: never
        Insert: {
          cohort_id: string
          course_id: string
          created_at?: string
          deadline?: string | null
          id?: string
          is_mandatory?: boolean
        }
        Update: {
          cohort_id?: string
          course_id?: string
          created_at?: string
          deadline?: string | null
          id?: string
          is_mandatory?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cohort_courses_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
        ]
      }
      cohort_join_links: {
        Row: {
          cohort_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number | null
          tenant_id: string
          token: string
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          cohort_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          tenant_id: string
          token: string
          uses_count?: number
        }
        Update: {
          cohort_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          tenant_id?: string
          token?: string
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "cohort_join_links_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_join_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_join_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_join_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cohort_members: {
        Row: {
          added_at: string
          cohort_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          cohort_id: string
          id?: string
          user_id: string
        }
        Update: {
          added_at?: string
          cohort_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cohort_members_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
        ]
      }
      cohorts: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          department: string | null
          end_date: string
          id: string
          name: string
          seat_limit: number
          start_date: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          end_date: string
          id?: string
          name: string
          seat_limit?: number
          start_date: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          end_date?: string
          id?: string
          name?: string
          seat_limit?: number
          start_date?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cohorts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohorts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohorts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      corporate_invitations: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          auto_reminder: boolean
          cohort_id: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string | null
          id: string
          invited_by: string | null
          status: string
          tenant_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          auto_reminder?: boolean
          cohort_id?: string | null
          created_at?: string
          email: string
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by?: string | null
          status?: string
          tenant_id: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          auto_reminder?: boolean
          cohort_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string | null
          id?: string
          invited_by?: string | null
          status?: string
          tenant_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "corporate_invitations_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corporate_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corporate_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corporate_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      course_bookmarks: {
        Row: {
          course_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      course_reviews: {
        Row: {
          course_id: string
          created_at: string
          id: string
          rating: number
          review_text: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          rating: number
          review_text?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          rating?: number
          review_text?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          instructor_id: string
          is_published: boolean
          language: string
          learning_outcomes: string[]
          level: string
          price: number
          promo_video_url: string | null
          rating: number | null
          requirements: string[]
          short_description: string | null
          status: string
          students_count: number | null
          subtitle: string | null
          tags: string[]
          target_audience: string[]
          tenant_id: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          instructor_id: string
          is_published?: boolean
          language?: string
          learning_outcomes?: string[]
          level?: string
          price?: number
          promo_video_url?: string | null
          rating?: number | null
          requirements?: string[]
          short_description?: string | null
          status?: string
          students_count?: number | null
          subtitle?: string | null
          tags?: string[]
          target_audience?: string[]
          tenant_id?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          instructor_id?: string
          is_published?: boolean
          language?: string
          learning_outcomes?: string[]
          level?: string
          price?: number
          promo_video_url?: string | null
          rating?: number | null
          requirements?: string[]
          short_description?: string | null
          status?: string
          students_count?: number | null
          subtitle?: string | null
          tags?: string[]
          target_audience?: string[]
          tenant_id?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_requests: {
        Row: {
          assigned_to: string | null
          contact_method: Database["public"]["Enums"]["demo_contact_method"]
          country: string
          created_at: string
          email: string
          extra_details: NonNullable<Json>
          full_name: string
          id: string
          message: string | null
          organization_name: string | null
          phone: string
          preferred_demo_date: string | null
          status: Database["public"]["Enums"]["demo_request_status"]
          updated_at: string
          user_type: Database["public"]["Enums"]["demo_user_type"]
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          contact_method?: Database["public"]["Enums"]["demo_contact_method"]
          country: string
          created_at?: string
          email: string
          extra_details?: NonNullable<Json>
          full_name: string
          id?: string
          message?: string | null
          organization_name?: string | null
          phone: string
          preferred_demo_date?: string | null
          status?: Database["public"]["Enums"]["demo_request_status"]
          updated_at?: string
          user_type: Database["public"]["Enums"]["demo_user_type"]
        }
        Update: {
          assigned_to?: string | null
          contact_method?: Database["public"]["Enums"]["demo_contact_method"]
          country?: string
          created_at?: string
          email?: string
          extra_details?: NonNullable<Json>
          full_name?: string
          id?: string
          message?: string | null
          organization_name?: string | null
          phone?: string
          preferred_demo_date?: string | null
          status?: Database["public"]["Enums"]["demo_request_status"]
          updated_at?: string
          user_type?: Database["public"]["Enums"]["demo_user_type"]
        }
        Relationships: []
      }
      discussions: {
        Row: {
          content: string
          created_at: string
          id: string
          lesson_id: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          lesson_id: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          lesson_id?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discussions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discussions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "discussions"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      enrollments: {
        Row: {
          completed_at: string | null
          course_id: string
          enrolled_at: string
          id: string
          last_accessed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          course_id: string
          enrolled_at?: string
          id?: string
          last_accessed_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string
          enrolled_at?: string
          id?: string
          last_accessed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_courses: {
        Row: {
          assigned_at: string
          course_id: string
          id: string
          institution_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          course_id: string
          id?: string
          institution_id: string
        }
        Update: {
          assigned_at?: string
          course_id?: string
          id?: string
          institution_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institution_courses_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_members: {
        Row: {
          id: string
          institution_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          institution_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          id?: string
          institution_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_members_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      instructor_applications: {
        Row: {
          course_description: string
          course_title: string
          created_at: string
          created_user_id: string | null
          email: string
          experience: string | null
          expertise: string | null
          full_name: string
          id: string
          phone: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_description: string
          course_title: string
          created_at?: string
          created_user_id?: string | null
          email: string
          experience?: string | null
          expertise?: string | null
          full_name: string
          id?: string
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          course_description?: string
          course_title?: string
          created_at?: string
          created_user_id?: string | null
          email?: string
          experience?: string | null
          expertise?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          created_at: string
          enrollment_id: string
          id: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          enrollment_id: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          enrollment_id?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_resources: {
        Row: {
          created_at: string
          external_url: string | null
          file_url: string | null
          id: string
          kind: string
          lesson_id: string
          position: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          lesson_id: string
          position?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_url?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          lesson_id?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_resources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          content: string | null
          created_at: string
          discussion_enabled: boolean
          duration_minutes: number | null
          file_url: string | null
          id: string
          lesson_type: string
          module_id: string
          position: number
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          discussion_enabled?: boolean
          duration_minutes?: number | null
          file_url?: string | null
          id?: string
          lesson_type?: string
          module_id: string
          position?: number
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string
          discussion_enabled?: boolean
          duration_minutes?: number | null
          file_url?: string | null
          id?: string
          lesson_type?: string
          module_id?: string
          position?: number
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      live_session_attendees: {
        Row: {
          assigned_at: string
          attended: boolean | null
          cohort_id: string | null
          id: string
          marked_at: string | null
          marked_by: string | null
          session_id: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          attended?: boolean | null
          cohort_id?: string | null
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          session_id: string
          source?: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          attended?: boolean | null
          cohort_id?: string | null
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          session_id?: string
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      live_sessions: {
        Row: {
          course_id: string | null
          created_at: string
          created_by: string | null
          duration_minutes: number
          id: string
          meeting_url: string
          provider: string
          recurrence: NonNullable<Json>
          seat_limit: number | null
          series_id: string | null
          starts_at: string
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          meeting_url: string
          provider?: string
          recurrence?: NonNullable<Json>
          seat_limit?: number | null
          series_id?: string | null
          starts_at: string
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          meeting_url?: string
          provider?: string
          recurrence?: NonNullable<Json>
          seat_limit?: number | null
          series_id?: string | null
          starts_at?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          position: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          position?: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      news_posts: {
        Row: {
          content: string | null
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          is_published: boolean
          published_at: string
          slug: string
          sort_order: number
          tag: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_published?: boolean
          published_at?: string
          slug: string
          sort_order?: number
          tag?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_published?: boolean
          published_at?: string
          slug?: string
          sort_order?: number
          tag?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          course_id: string | null
          created_at: string
          id: string
          link: string | null
          message: string
          metadata: NonNullable<Json>
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          message: string
          metadata?: NonNullable<Json>
          read_at?: string | null
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          metadata?: NonNullable<Json>
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          id: string
          is_public: boolean
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_public?: boolean
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          id?: string
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          department_id: string | null
          full_name: string | null
          id: string
          is_suspended: boolean
          last_active_at: string | null
          password_changed: boolean
          tenant_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department_id?: string | null
          full_name?: string | null
          id?: string
          is_suspended?: boolean
          last_active_at?: string | null
          password_changed?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department_id?: string | null
          full_name?: string | null
          id?: string
          is_suspended?: boolean
          last_active_at?: string | null
          password_changed?: boolean
          tenant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          amount: number
          completed_at: string | null
          course_id: string
          created_at: string
          id: string
          payment_method: string
          payment_reference: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          completed_at?: string | null
          course_id: string
          created_at?: string
          id?: string
          payment_method?: string
          payment_reference?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          completed_at?: string | null
          course_id?: string
          created_at?: string
          id?: string
          payment_method?: string
          payment_reference?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          id: string
          passed: boolean
          quiz_id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          passed?: boolean
          quiz_id: string
          score?: number
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          passed?: boolean
          quiz_id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          correct_answer_index: number
          created_at: string
          explanation: string | null
          id: string
          options: NonNullable<Json>
          position: number
          question_text: string
          question_type: string
          quiz_id: string
        }
        ComputedFields: never
        Insert: {
          correct_answer_index: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: NonNullable<Json>
          position?: number
          question_text: string
          question_type?: string
          quiz_id: string
        }
        Update: {
          correct_answer_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: NonNullable<Json>
          position?: number
          question_text?: string
          question_type?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          created_at: string
          id: string
          lesson_id: string
          passing_score: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lesson_id: string
          passing_score?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson_id?: string
          passing_score?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      report_runs: {
        Row: {
          created_at: string
          created_by: string | null
          csv_path: string | null
          error_message: string | null
          filters: NonNullable<Json>
          id: string
          pdf_path: string | null
          status: string
          summary: NonNullable<Json>
          tenant_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          csv_path?: string | null
          error_message?: string | null
          filters?: NonNullable<Json>
          id?: string
          pdf_path?: string | null
          status?: string
          summary?: NonNullable<Json>
          tenant_id: string
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          csv_path?: string | null
          error_message?: string | null
          filters?: NonNullable<Json>
          id?: string
          pdf_path?: string | null
          status?: string
          summary?: NonNullable<Json>
          tenant_id?: string
          type?: string
        }
        Relationships: []
      }
      report_schedules: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          filters: NonNullable<Json>
          frequency: string
          id: string
          last_run_at: string | null
          next_run_at: string
          recipients: string[]
          tenant_id: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          filters?: NonNullable<Json>
          frequency: string
          id?: string
          last_run_at?: string | null
          next_run_at?: string
          recipients?: string[]
          tenant_id: string
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          filters?: NonNullable<Json>
          frequency?: string
          id?: string
          last_run_at?: string | null
          next_run_at?: string
          recipients?: string[]
          tenant_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_shares: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          report_run_id: string
          tenant_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          report_run_id: string
          tenant_id: string
          token: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          report_run_id?: string
          tenant_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_shares_report_run_id_fkey"
            columns: ["report_run_id"]
            isOneToOne: false
            referencedRelation: "report_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          created_at: string
          description: string | null
          file_name: string | null
          file_size_bytes: number | null
          file_type: string | null
          file_url: string
          id: string
          is_active: boolean
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          is_active?: boolean
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      search_history: {
        Row: {
          created_at: string
          filters: NonNullable<Json>
          id: string
          query: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          query: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          query?: string
          user_id?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      student_invitations: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          course_ids: string[]
          created_at: string
          email: string
          expires_at: string
          full_name: string
          id: string
          institution_id: string | null
          invited_by: string
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          course_ids?: string[]
          created_at?: string
          email: string
          expires_at?: string
          full_name: string
          id?: string
          institution_id?: string | null
          invited_by: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          course_ids?: string[]
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string
          id?: string
          institution_id?: string | null
          invited_by?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_invitations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tenant_activity_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          target_id: string | null
          target_type: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
          tenant_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      tenant_admins: {
        Row: {
          created_at: string
          id: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_admins_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_admins_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_admins_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_departments: {
        Row: {
          created_at: string
          head_user_id: string | null
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          head_user_id?: string | null
          id?: string
          name: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          head_user_id?: string | null
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_departments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_departments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_departments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_invoices: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_number: string
          issued_at: string
          paid_at: string | null
          pdf_url: string | null
          period_end: string | null
          period_start: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_number: string
          issued_at?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_number?: string
          issued_at?: string
          paid_at?: string | null
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_onboarding_config: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          org_type: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          org_type: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          org_type?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_onboarding_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_onboarding_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_onboarding_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_signup_requests: {
        Row: {
          cohort_id: string | null
          created_at: string
          department: string | null
          email: string
          full_name: string
          id: string
          message: string | null
          phone: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["tenant_signup_status"]
          tenant_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cohort_id?: string | null
          created_at?: string
          department?: string | null
          email: string
          full_name: string
          id?: string
          message?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["tenant_signup_status"]
          tenant_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cohort_id?: string | null
          created_at?: string
          department?: string | null
          email?: string
          full_name?: string
          id?: string
          message?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["tenant_signup_status"]
          tenant_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_signup_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_signup_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_signup_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          admin_email: string
          beneficiary_label: string
          billing_cycle: string
          brand_color: string
          created_at: string
          created_by: string | null
          currency: string
          custom_domain: string | null
          feature_flags: NonNullable<Json>
          id: string
          instructor_limit: number
          logo_url: string | null
          monthly_amount: number
          name: string
          next_renewal: string | null
          payment_method: string | null
          plan: Database["public"]["Enums"]["tenant_plan"]
          seat_limit: number
          secondary_color: string | null
          slug: string
          status: Database["public"]["Enums"]["tenant_status"]
          storage_limit_gb: number
          type: Database["public"]["Enums"]["tenant_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_email: string
          beneficiary_label?: string
          billing_cycle?: string
          brand_color?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          custom_domain?: string | null
          feature_flags?: NonNullable<Json>
          id?: string
          instructor_limit?: number
          logo_url?: string | null
          monthly_amount?: number
          name: string
          next_renewal?: string | null
          payment_method?: string | null
          plan?: Database["public"]["Enums"]["tenant_plan"]
          seat_limit?: number
          secondary_color?: string | null
          slug: string
          status?: Database["public"]["Enums"]["tenant_status"]
          storage_limit_gb?: number
          type: Database["public"]["Enums"]["tenant_type"]
          updated_at?: string
        }
        Update: {
          admin_email?: string
          beneficiary_label?: string
          billing_cycle?: string
          brand_color?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          custom_domain?: string | null
          feature_flags?: NonNullable<Json>
          id?: string
          instructor_limit?: number
          logo_url?: string | null
          monthly_amount?: number
          name?: string
          next_renewal?: string | null
          payment_method?: string | null
          plan?: Database["public"]["Enums"]["tenant_plan"]
          seat_limit?: number
          secondary_color?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["tenant_status"]
          storage_limit_gb?: number
          type?: Database["public"]["Enums"]["tenant_type"]
          updated_at?: string
        }
        Relationships: []
      }
      trainee_mentors: {
        Row: {
          assigned_at: string
          mentor_user_id: string
          tenant_id: string
          trainee_user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          mentor_user_id: string
          tenant_id: string
          trainee_user_id: string
        }
        Update: {
          assigned_at?: string
          mentor_user_id?: string
          tenant_id?: string
          trainee_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainee_mentors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainee_mentors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainee_mentors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      trainee_notes: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          tenant_id: string
          trainee_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          tenant_id: string
          trainee_user_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          tenant_id?: string
          trainee_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainee_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainee_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainee_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "public_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenant_branding"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          browser: string | null
          created_at: string
          device: string | null
          id: string
          ip: string | null
          last_active_at: string
          os: string | null
          session_key: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          created_at?: string
          device?: string | null
          id?: string
          ip?: string | null
          last_active_at?: string
          os?: string | null
          session_key: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          browser?: string | null
          created_at?: string
          device?: string | null
          id?: string
          ip?: string | null
          last_active_at?: string
          os?: string | null
          session_key?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          full_name: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          full_name?: string | null
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          full_name?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      public_tenants: {
        Row: {
          brand_color: string | null
          created_at: string | null
          custom_domain: string | null
          feature_flags: Json | null
          id: string | null
          instructor_limit: number | null
          logo_url: string | null
          name: string | null
          seat_limit: number | null
          slug: string | null
          status: Database["public"]["Enums"]["tenant_status"] | null
          storage_limit_gb: number | null
          type: Database["public"]["Enums"]["tenant_type"] | null
        }
        ComputedFields: never
        Insert: {
          brand_color?: string | null
          created_at?: string | null
          custom_domain?: string | null
          feature_flags?: Json | null
          id?: string | null
          instructor_limit?: number | null
          logo_url?: string | null
          name?: string | null
          seat_limit?: number | null
          slug?: string | null
          status?: Database["public"]["Enums"]["tenant_status"] | null
          storage_limit_gb?: number | null
          type?: Database["public"]["Enums"]["tenant_type"] | null
        }
        Update: {
          brand_color?: string | null
          created_at?: string | null
          custom_domain?: string | null
          feature_flags?: Json | null
          id?: string | null
          instructor_limit?: number | null
          logo_url?: string | null
          name?: string | null
          seat_limit?: number | null
          slug?: string | null
          status?: Database["public"]["Enums"]["tenant_status"] | null
          storage_limit_gb?: number | null
          type?: Database["public"]["Enums"]["tenant_type"] | null
        }
        Relationships: []
      }
      tenant_branding: {
        Row: {
          beneficiary_label: string | null
          brand_color: string | null
          custom_domain: string | null
          id: string | null
          logo_url: string | null
          name: string | null
          secondary_color: string | null
          slug: string | null
          status: Database["public"]["Enums"]["tenant_status"] | null
          type: Database["public"]["Enums"]["tenant_type"] | null
        }
        ComputedFields: never
        Insert: {
          beneficiary_label?: string | null
          brand_color?: string | null
          custom_domain?: string | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          secondary_color?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["tenant_status"] | null
          type?: Database["public"]["Enums"]["tenant_type"] | null
        }
        Update: {
          beneficiary_label?: string | null
          brand_color?: string | null
          custom_domain?: string | null
          id?: string | null
          logo_url?: string | null
          name?: string | null
          secondary_color?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["tenant_status"] | null
          type?: Database["public"]["Enums"]["tenant_type"] | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_access_course: {
        Args: { _course_id: string; _user: string }
        Returns: boolean
      }
      cohort_tenant_id: { Args: { _cohort_id: string }; Returns: string }
      course_of_lesson: { Args: { _lesson_id: string }; Returns: string }
      course_of_quiz: { Args: { _quiz_id: string }; Returns: string }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      generate_inactivity_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_invitation_by_token: {
        Args: { _token: string }
        Returns: {
          course_ids: string[]
          email: string
          expires_at: string
          full_name: string
          id: string
          institution_id: string
          status: Database["public"]["Enums"]["invitation_status"]
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_cohort_member: {
        Args: { _cohort_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_tenant_admin: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      live_session_tenant_id: { Args: { _session_id: string }; Returns: string }
      log_audit: {
        Args: {
          _action: string
          _metadata?: Json
          _target_id?: string
          _target_label?: string
          _target_type?: string
          _tenant_id?: string
        }
        Returns: string
      }
      log_tenant_activity: {
        Args: {
          _action: string
          _metadata?: Json
          _target_id?: string
          _target_type?: string
          _tenant_id: string
        }
        Returns: string
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      send_announcement: {
        Args: {
          _audience_type: string
          _message: string
          _target_role?: Database["public"]["Enums"]["app_role"]
          _target_tenant_id?: string
          _title: string
        }
        Returns: string
      }
      tenant_seat_usage: { Args: { _tenant_id: string }; Returns: number }
      user_can_access_lesson_file: {
        Args: { _file_url: string; _user_id: string }
        Returns: boolean
      }
      user_tenant_id: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      app_role:
        | "student"
        | "instructor"
        | "admin"
        | "tenant_admin"
        | "consultant"
        | "super_admin"
      demo_contact_method: "email" | "phone" | "whatsapp"
      demo_request_status:
        | "pending"
        | "contacted"
        | "scheduled"
        | "completed"
        | "rejected"
      demo_user_type: "institution" | "ngo" | "corporate" | "individual"
      invitation_status: "pending" | "accepted" | "expired" | "revoked"
      notification_type: "course_completed" | "course_inactive" | "general"
      tenant_plan: "freemium" | "growth" | "enterprise" | "custom"
      tenant_signup_status: "pending" | "approved" | "rejected" | "waitlist"
      tenant_status: "active" | "suspended" | "trial"
      tenant_type: "institution" | "corporate" | "ngo" | "individual"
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
      app_role: [
        "student",
        "instructor",
        "admin",
        "tenant_admin",
        "consultant",
        "super_admin",
      ],
      demo_contact_method: ["email", "phone", "whatsapp"],
      demo_request_status: [
        "pending",
        "contacted",
        "scheduled",
        "completed",
        "rejected",
      ],
      demo_user_type: ["institution", "ngo", "corporate", "individual"],
      invitation_status: ["pending", "accepted", "expired", "revoked"],
      notification_type: ["course_completed", "course_inactive", "general"],
      tenant_plan: ["freemium", "growth", "enterprise", "custom"],
      tenant_signup_status: ["pending", "approved", "rejected", "waitlist"],
      tenant_status: ["active", "suspended", "trial"],
      tenant_type: ["institution", "corporate", "ngo", "individual"],
    },
  },
} as const
