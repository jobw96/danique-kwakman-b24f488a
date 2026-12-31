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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      hq_aftercare: {
        Row: {
          created_at: string
          purchase_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          purchase_id: string
        }
        Update: {
          created_at?: string
          purchase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_aftercare_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: true
            referencedRelation: "hq_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_checklist_items: {
        Row: {
          active: boolean
          anchor: string
          created_at: string
          id: string
          list: string
          marker: string | null
          offset_days: number
          optional: boolean
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          anchor: string
          created_at?: string
          id?: string
          list: string
          marker?: string | null
          offset_days?: number
          optional?: boolean
          position?: number
          title: string
        }
        Update: {
          active?: boolean
          anchor?: string
          created_at?: string
          id?: string
          list?: string
          marker?: string | null
          offset_days?: number
          optional?: boolean
          position?: number
          title?: string
        }
        Relationships: []
      }
      hq_clients: {
        Row: {
          channel: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string
          review_asked_on: string | null
          review_received: boolean
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string
          review_asked_on?: string | null
          review_received?: boolean
          status?: string
          updated_at?: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string
          review_asked_on?: string | null
          review_received?: boolean
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      hq_days_off: {
        Row: {
          created_at: string
          from_day: string
          id: string
          kind: string
          label: string
          to_day: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_day: string
          id?: string
          kind: string
          label?: string
          to_day: string
        }
        Update: {
          created_at?: string
          from_day?: string
          id?: string
          kind?: string
          label?: string
          to_day?: string
        }
        Relationships: []
      }
      hq_downloads: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      hq_fixed_costs: {
        Row: {
          amount: number
          created_at: string
          id: string
          name: string
          period: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          name: string
          period: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          name?: string
          period?: string
        }
        Relationships: []
      }
      hq_history: {
        Row: {
          action: string
          client_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          client_id: string
          created_at?: string
          id?: string
        }
        Update: {
          action?: string
          client_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_ig_days: {
        Row: {
          day: string
          followers: number
        }
        ComputedFields: never
        Insert: {
          day: string
          followers: number
        }
        Update: {
          day?: string
          followers?: number
        }
        Relationships: []
      }
      hq_ig_posts: {
        Row: {
          caption: string
          comments: number | null
          kind: string
          likes: number | null
          media_id: string
          permalink: string
          posted_at: string
          reach: number | null
          saves: number | null
          shares: number | null
          updated_at: string
          views: number | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          comments?: number | null
          kind?: string
          likes?: number | null
          media_id: string
          permalink?: string
          posted_at: string
          reach?: number | null
          saves?: number | null
          shares?: number | null
          updated_at?: string
          views?: number | null
        }
        Update: {
          caption?: string
          comments?: number | null
          kind?: string
          likes?: number | null
          media_id?: string
          permalink?: string
          posted_at?: string
          reach?: number | null
          saves?: number | null
          shares?: number | null
          updated_at?: string
          views?: number | null
        }
        Relationships: []
      }
      hq_ig_state: {
        Row: {
          followers: number | null
          goal: number
          problem: string
          singleton: boolean
          synced_at: string | null
          token_expires_at: string | null
          token_kind: string
          username: string
        }
        ComputedFields: never
        Insert: {
          followers?: number | null
          goal?: number
          problem?: string
          singleton?: boolean
          synced_at?: string | null
          token_expires_at?: string | null
          token_kind?: string
          username?: string
        }
        Update: {
          followers?: number | null
          goal?: number
          problem?: string
          singleton?: boolean
          synced_at?: string | null
          token_expires_at?: string | null
          token_kind?: string
          username?: string
        }
        Relationships: []
      }
      hq_ig_token: {
        Row: {
          expires_at: string | null
          refreshed_at: string
          seed_hash: string
          singleton: boolean
          token: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          refreshed_at?: string
          seed_hash: string
          singleton?: boolean
          token: string
        }
        Update: {
          expires_at?: string | null
          refreshed_at?: string
          seed_hash?: string
          singleton?: boolean
          token?: string
        }
        Relationships: []
      }
      hq_ig_weeks: {
        Row: {
          reach: number | null
          updated_at: string
          views: number | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          reach?: number | null
          updated_at?: string
          views?: number | null
          week_start: string
        }
        Update: {
          reach?: number | null
          updated_at?: string
          views?: number | null
          week_start?: string
        }
        Relationships: []
      }
      hq_import_changes: {
        Row: {
          action: string
          before: Json | null
          id: number
          import_id: string
          row_id: string
          seq: number
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          before?: Json | null
          id?: never
          import_id: string
          row_id: string
          seq: number
          table_name: string
        }
        Update: {
          action?: string
          before?: Json | null
          id?: never
          import_id?: string
          row_id?: string
          seq?: number
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_import_changes_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "hq_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_imports: {
        Row: {
          counts: NonNullable<Json>
          created_at: string
          id: string
          kind: string
          undone_at: string | null
        }
        ComputedFields: never
        Insert: {
          counts?: NonNullable<Json>
          created_at?: string
          id?: string
          kind: string
          undone_at?: string | null
        }
        Update: {
          counts?: NonNullable<Json>
          created_at?: string
          id?: string
          kind?: string
          undone_at?: string | null
        }
        Relationships: []
      }
      hq_kb_items: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          title: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          category: string
          created_at?: string
          id?: string
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      hq_lead_contacts: {
        Row: {
          channel: string
          contact_date: string
          created_at: string
          id: string
          lead_id: string
          note: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          contact_date: string
          created_at?: string
          id?: string
          lead_id: string
          note?: string
        }
        Update: {
          channel?: string
          contact_date?: string
          created_at?: string
          id?: string
          lead_id?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_lead_contacts_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "hq_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_lead_downloads: {
        Row: {
          download_id: string
          id: string
          lead_id: string
          requested_at: string | null
        }
        ComputedFields: never
        Insert: {
          download_id: string
          id?: string
          lead_id: string
          requested_at?: string | null
        }
        Update: {
          download_id?: string
          id?: string
          lead_id?: string
          requested_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hq_lead_downloads_download_id_fkey"
            columns: ["download_id"]
            isOneToOne: false
            referencedRelation: "hq_downloads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_lead_downloads_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "hq_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_leads: {
        Row: {
          bought: string[]
          channel: string | null
          client_id: string | null
          created_at: string
          email: string | null
          follow_up: string | null
          id: string
          instagram: string
          interest: string | null
          intro_date: string | null
          kind: string | null
          last_activity: string
          last_bought: string | null
          lost_reason: string
          mb_contact_id: number | null
          name: string
          source: string
          status: string
          updated_at: string
          warmth: string
        }
        ComputedFields: never
        Insert: {
          bought?: string[]
          channel?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          follow_up?: string | null
          id?: string
          instagram?: string
          interest?: string | null
          intro_date?: string | null
          kind?: string | null
          last_activity?: string
          last_bought?: string | null
          lost_reason?: string
          mb_contact_id?: number | null
          name: string
          source?: string
          status?: string
          updated_at?: string
          warmth?: string
        }
        Update: {
          bought?: string[]
          channel?: string | null
          client_id?: string | null
          created_at?: string
          email?: string | null
          follow_up?: string | null
          id?: string
          instagram?: string
          interest?: string | null
          intro_date?: string | null
          kind?: string | null
          last_activity?: string
          last_bought?: string | null
          lost_reason?: string
          mb_contact_id?: number | null
          name?: string
          source?: string
          status?: string
          updated_at?: string
          warmth?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_mb_sources: {
        Row: {
          download_id: string | null
          kind: string
          mb_id: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          download_id?: string | null
          kind: string
          mb_id: number
          name?: string
          updated_at?: string
        }
        Update: {
          download_id?: string | null
          kind?: string
          mb_id?: number
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_mb_sources_download_id_fkey"
            columns: ["download_id"]
            isOneToOne: false
            referencedRelation: "hq_downloads"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_mb_state: {
        Row: {
          singleton: boolean
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          singleton?: boolean
          synced_at?: string | null
        }
        Update: {
          singleton?: boolean
          synced_at?: string | null
        }
        Relationships: []
      }
      hq_offerings: {
        Row: {
          archived: boolean
          created_at: string
          duration: string | null
          id: string
          kind: string
          link: string | null
          name: string
          position: number
          price: string
          section: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          duration?: string | null
          id?: string
          kind: string
          link?: string | null
          name: string
          position?: number
          price: string
          section: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          duration?: string | null
          id?: string
          kind?: string
          link?: string | null
          name?: string
          position?: number
          price?: string
          section?: string
          updated_at?: string
        }
        Relationships: []
      }
      hq_owner: {
        Row: {
          singleton: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          singleton?: boolean
          user_id: string
        }
        Update: {
          singleton?: boolean
          user_id?: string
        }
        Relationships: []
      }
      hq_pots: {
        Row: {
          balance: number
          id: string
          monthly: number
          name: string
          position: number
          target: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          id?: string
          monthly?: number
          name: string
          position?: number
          target?: number
          updated_at?: string
        }
        Update: {
          balance?: number
          id?: string
          monthly?: number
          name?: string
          position?: number
          target?: number
          updated_at?: string
        }
        Relationships: []
      }
      hq_pp_events: {
        Row: {
          id: string
          processed_at: string | null
          received_at: string
          rule_id: number
          sent_at: string
          trigger_type: string
          triggerable_id: number
          triggerable_type: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          processed_at?: string | null
          received_at?: string
          rule_id?: number
          sent_at?: string
          trigger_type: string
          triggerable_id: number
          triggerable_type: string
        }
        Update: {
          id?: string
          processed_at?: string | null
          received_at?: string
          rule_id?: number
          sent_at?: string
          trigger_type?: string
          triggerable_id?: number
          triggerable_type?: string
        }
        Relationships: []
      }
      hq_pp_orders: {
        Row: {
          amount_excl: number
          amount_incl: number
          client_id: string | null
          email: string
          invoice_number: string | null
          is_first: boolean
          mode: string
          name: string
          order_id: number
          ordered_at: string
          paid_at: string | null
          product_ids: number[]
          purchase_id: string | null
          status: string
          subscription_id: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_excl?: number
          amount_incl?: number
          client_id?: string | null
          email?: string
          invoice_number?: string | null
          is_first?: boolean
          mode?: string
          name?: string
          order_id: number
          ordered_at: string
          paid_at?: string | null
          product_ids?: number[]
          purchase_id?: string | null
          status: string
          subscription_id?: number | null
          title?: string
          updated_at?: string
        }
        Update: {
          amount_excl?: number
          amount_incl?: number
          client_id?: string | null
          email?: string
          invoice_number?: string | null
          is_first?: boolean
          mode?: string
          name?: string
          order_id?: number
          ordered_at?: string
          paid_at?: string | null
          product_ids?: number[]
          purchase_id?: string | null
          status?: string
          subscription_id?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_pp_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_pp_orders_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "hq_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_pp_products: {
        Row: {
          confirmed: boolean
          offer: string | null
          pp_type: string
          product_id: number
          sessions: number
          terms: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmed?: boolean
          offer?: string | null
          pp_type?: string
          product_id: number
          sessions?: number
          terms?: number
          title?: string
          updated_at?: string
        }
        Update: {
          confirmed?: boolean
          offer?: string | null
          pp_type?: string
          product_id?: number
          sessions?: number
          terms?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      hq_pp_state: {
        Row: {
          orders: number
          products: number
          singleton: boolean
          subscriptions: number
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          orders?: number
          products?: number
          singleton?: boolean
          subscriptions?: number
          synced_at?: string | null
        }
        Update: {
          orders?: number
          products?: number
          singleton?: boolean
          subscriptions?: number
          synced_at?: string | null
        }
        Relationships: []
      }
      hq_pp_subscriptions: {
        Row: {
          amount_excl: number
          amount_incl: number
          client_id: string | null
          email: string
          label: string
          latest_status: string | null
          mode: string
          name: string
          next_at: string | null
          product_id: number | null
          purchase_id: string | null
          subscription_id: number
          terms_paid: number
          terms_total: number | null
          upcoming: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_excl?: number
          amount_incl?: number
          client_id?: string | null
          email?: string
          label?: string
          latest_status?: string | null
          mode?: string
          name?: string
          next_at?: string | null
          product_id?: number | null
          purchase_id?: string | null
          subscription_id: number
          terms_paid?: number
          terms_total?: number | null
          upcoming?: string[]
          updated_at?: string
        }
        Update: {
          amount_excl?: number
          amount_incl?: number
          client_id?: string | null
          email?: string
          label?: string
          latest_status?: string | null
          mode?: string
          name?: string
          next_at?: string | null
          product_id?: number | null
          purchase_id?: string | null
          subscription_id?: number
          terms_paid?: number
          terms_total?: number | null
          upcoming?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_pp_subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_pp_subscriptions_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "hq_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_project_steps: {
        Row: {
          created_at: string
          done: boolean
          due_date: string | null
          id: string
          position: number
          project_id: string
          task_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          position?: number
          project_id: string
          task_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due_date?: string | null
          id?: string
          position?: number
          project_id?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_project_steps_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "hq_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_project_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "hq_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_projects: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          key_date: string | null
          photo_path: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          id?: string
          key_date?: string | null
          photo_path?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          key_date?: string | null
          photo_path?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      hq_purchases: {
        Row: {
          client_id: string
          completed_sessions: number
          created_at: string
          end_date: string | null
          id: string
          next_appointment: string | null
          offer: string
          payment_status: string
          start_date: string | null
          total_sessions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          completed_sessions?: number
          created_at?: string
          end_date?: string | null
          id?: string
          next_appointment?: string | null
          offer: string
          payment_status?: string
          start_date?: string | null
          total_sessions?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          completed_sessions?: number
          created_at?: string
          end_date?: string | null
          id?: string
          next_appointment?: string | null
          offer?: string
          payment_status?: string
          start_date?: string | null
          total_sessions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_purchases_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_settings: {
        Row: {
          capacity: number
          mail_days: number[]
          mail_enabled: boolean
          mail_hour: number
          mail_sent_on: string | null
          singleton: boolean
          tax_percent: number
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          mail_days?: number[]
          mail_enabled?: boolean
          mail_hour?: number
          mail_sent_on?: string | null
          singleton?: boolean
          tax_percent?: number
        }
        Update: {
          capacity?: number
          mail_days?: number[]
          mail_enabled?: boolean
          mail_hour?: number
          mail_sent_on?: string | null
          singleton?: boolean
          tax_percent?: number
        }
        Relationships: []
      }
      hq_tasks: {
        Row: {
          client_id: string | null
          completed_at: string | null
          created_at: string
          deadline: string | null
          estimate: string | null
          from_checklist: boolean
          id: string
          marker: string | null
          optional: boolean
          planned_date: string | null
          purchase_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          estimate?: string | null
          from_checklist?: boolean
          id?: string
          marker?: string | null
          optional?: boolean
          planned_date?: string | null
          purchase_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          estimate?: string | null
          from_checklist?: boolean
          id?: string
          marker?: string | null
          optional?: boolean
          planned_date?: string | null
          purchase_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_tasks_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "hq_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_tests: {
        Row: {
          client_id: string
          created_at: string
          discussed_on: string | null
          id: string
          invoice_paid_on: string | null
          invoice_received_on: string | null
          kind: string
          kit_sent_on: string | null
          requested_on: string
          result_in_on: string | null
          returned_on: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          discussed_on?: string | null
          id?: string
          invoice_paid_on?: string | null
          invoice_received_on?: string | null
          kind: string
          kit_sent_on?: string | null
          requested_on: string
          result_in_on?: string | null
          returned_on?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          discussed_on?: string | null
          id?: string
          invoice_paid_on?: string | null
          invoice_received_on?: string | null
          kind?: string
          kit_sent_on?: string | null
          requested_on?: string
          result_in_on?: string | null
          returned_on?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_tests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "hq_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_traject_steps: {
        Row: {
          anchor: string
          created_at: string
          done: boolean
          done_at: string | null
          due_date: string | null
          estimate: string | null
          id: string
          kind: string
          offset_days: number
          optional: boolean
          phase: string
          position: number
          purchase_id: string
          task_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          anchor?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          estimate?: string | null
          id?: string
          kind: string
          offset_days?: number
          optional?: boolean
          phase: string
          position: number
          purchase_id: string
          task_id?: string | null
          title: string
        }
        Update: {
          anchor?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          due_date?: string | null
          estimate?: string | null
          id?: string
          kind?: string
          offset_days?: number
          optional?: boolean
          phase?: string
          position?: number
          purchase_id?: string
          task_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "hq_traject_steps_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "hq_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hq_traject_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "hq_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      hq_traject_template: {
        Row: {
          anchor: string
          created_at: string
          estimate: string | null
          id: string
          kind: string
          offer: string
          offset_days: number
          optional: boolean
          phase: string
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          anchor?: string
          created_at?: string
          estimate?: string | null
          id?: string
          kind: string
          offer?: string
          offset_days?: number
          optional?: boolean
          phase: string
          position?: number
          title: string
        }
        Update: {
          anchor?: string
          created_at?: string
          estimate?: string | null
          id?: string
          kind?: string
          offer?: string
          offset_days?: number
          optional?: boolean
          phase?: string
          position?: number
          title?: string
        }
        Relationships: []
      }
      hq_vat_returns: {
        Row: {
          filed_on: string
          quarter: string
        }
        ComputedFields: never
        Insert: {
          filed_on: string
          quarter: string
        }
        Update: {
          filed_on?: string
          quarter?: string
        }
        Relationships: []
      }
      hq_week_reviews: {
        Row: {
          created_at: string
          source: string
          summary: NonNullable<Json>
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          source: string
          summary: NonNullable<Json>
          week_start: string
        }
        Update: {
          created_at?: string
          source?: string
          summary?: NonNullable<Json>
          week_start?: string
        }
        Relationships: []
      }
      hq_weeks: {
        Row: {
          created_at: string
          moved_tasks: number
          source: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          moved_tasks?: number
          source: string
          week_start: string
        }
        Update: {
          created_at?: string
          moved_tasks?: number
          source?: string
          week_start?: string
        }
        Relationships: []
      }
      hq_work_hours: {
        Row: {
          day: string
          hours: number
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          day: string
          hours: number
          note?: string
          updated_at?: string
        }
        Update: {
          day?: string
          hours?: number
          note?: string
          updated_at?: string
        }
        Relationships: []
      }
      hq_workdays: {
        Row: {
          end_time: string | null
          kind: string
          note: string
          start_time: string | null
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          end_time?: string | null
          kind: string
          note?: string
          start_time?: string | null
          updated_at?: string
          weekday: number
        }
        Update: {
          end_time?: string | null
          kind?: string
          note?: string
          start_time?: string | null
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
      hq_year_dates: {
        Row: {
          created_at: string
          day: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          id?: string
          title: string
        }
        Update: {
          created_at?: string
          day?: string
          id?: string
          title?: string
        }
        Relationships: []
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
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hq_aftercare_sync: { Args: Record<PropertyKey, never>; Returns: number }
      hq_create_checklist: { Args: { _purchase: string }; Returns: number }
      hq_has_access: { Args: Record<PropertyKey, never>; Returns: boolean }
      hq_import_apply: {
        Args: { _counts: Json; _kind: string; _ops: Json }
        Returns: string
      }
      hq_import_clients: { Args: { rows: Json }; Returns: Json }
      hq_import_undo: { Args: Record<PropertyKey, never>; Returns: string }
      hq_leads_import: { Args: { _rows: Json }; Returns: Json }
      hq_plan_week: {
        Args: { _source: string; _week_start: string }
        Returns: Json
      }
      hq_pp_link: { Args: Record<PropertyKey, never>; Returns: Json }
      hq_save_week_review: {
        Args: { _source: string; _week_start: string }
        Returns: Json
      }
      hq_step_date: {
        Args: {
          _anchor: string
          _created: string
          _end: string
          _offset: number
          _start: string
        }
        Returns: string
      }
      hq_traject_end: {
        Args: { _offer: string; _start: string }
        Returns: string
      }
      hq_traject_months: { Args: { _offer: string }; Returns: number }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
