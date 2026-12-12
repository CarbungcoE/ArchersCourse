export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      colleges: {
        Row: { id: number; college_name: string };
        Insert: { id?: number; college_name: string };
        Update: { id?: number; college_name?: string };
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          full_name: string | null;
          year_level: number | null;
          degree: string | null;
          admin_status: boolean;
          college_id: number | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          year_level?: number | null;
          degree?: string | null;
          admin_status?: boolean;
          college_id?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          year_level?: number | null;
          degree?: string | null;
          admin_status?: boolean;
          college_id?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_profiles_college_id_fkey";
            columns: ["college_id"];
            isOneToOne: false;
            referencedRelation: "colleges";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          id: number;
          college_id: number;
          course_name: string;
          course_code: string;
          course_desc: string;
          course_type: string;
          course_avg_difficulty: number;
          course_rev_tot: number;
          is_demo: boolean;
          is_archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          college_id: number;
          course_name: string;
          course_code: string;
          course_desc?: string;
          course_type?: string;
          course_avg_difficulty?: number;
          course_rev_tot?: number;
          is_demo?: boolean;
          is_archived?: boolean;
          created_at?: string;
        };
        Update: {
          id?: number;
          college_id?: number;
          course_name?: string;
          course_code?: string;
          course_desc?: string;
          course_type?: string;
          course_avg_difficulty?: number;
          course_rev_tot?: number;
          is_demo?: boolean;
          is_archived?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_college_id_fkey";
            columns: ["college_id"];
            isOneToOne: false;
            referencedRelation: "colleges";
            referencedColumns: ["id"];
          },
        ];
      };
      course_requests: {
        Row: {
          id: number;
          user_id: string;
          college_id: number;
          approval_status: Database["public"]["Enums"]["course_request_status"];
          request_date: string;
          course_name: string;
          course_code: string;
          request_proof: string;
          course_info: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          college_id: number;
          approval_status?: Database["public"]["Enums"]["course_request_status"];
          request_date?: string;
          course_name: string;
          course_code: string;
          request_proof: string;
          course_info?: string;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          college_id?: number;
          approval_status?: Database["public"]["Enums"]["course_request_status"];
          request_date?: string;
          course_name?: string;
          course_code?: string;
          request_proof?: string;
          course_info?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_requests_college_id_fkey";
            columns: ["college_id"];
            isOneToOne: false;
            referencedRelation: "colleges";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "user_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          is_demo: boolean;
          id: number;
          user_id: string;
          course_id: number;
          original_course_id: number | null;
          review_title: string;
          review_body: string;
          review_date: string;
          review_tags: string[];
          review_difficulty: number;
          review_workload: number | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          course_id: number;
          original_course_id?: number | null;
          review_title: string;
          review_body: string;
          review_date?: string;
          review_tags?: string[];
          review_difficulty: number;
          review_workload?: number | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          course_id?: number;
          original_course_id?: number | null;
          review_title?: string;
          review_body?: string;
          review_date?: string;
          review_tags?: string[];
          review_difficulty?: number;
          review_workload?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "user_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      original_merged_courses: {
        Row: {
          original_course_id: number;
          merged_course_id: number;
          original_course_name: string;
          original_course_code: string;
        };
        Insert: {
          original_course_id: number;
          merged_course_id: number;
          original_course_name: string;
          original_course_code: string;
        };
        Update: Partial<Database["public"]["Tables"]["original_merged_courses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "original_merged_courses_original_course_id_fkey";
            columns: ["original_course_id"];
            isOneToOne: true;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "original_merged_courses_merged_course_id_fkey";
            columns: ["merged_course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      course_prerequisites: {
        Row: { course_id: number; prereq_course_id: number };
        Insert: { course_id: number; prereq_course_id: number };
        Update: { course_id?: number; prereq_course_id?: number };
        Relationships: [
          {
            foreignKeyName: "course_prerequisites_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "course_prerequisites_prereq_course_id_fkey";
            columns: ["prereq_course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      review_votes: {
        Row: { review_id: number; user_id: string; created_at: string };
        Insert: { review_id: number; user_id: string; created_at?: string };
        Update: { review_id?: number; user_id?: string; created_at?: string };
        Relationships: [
          {
            foreignKeyName: "review_votes_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "reviews";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "user_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      course_catalog: {
        Row: {
          id: number | null;
          college_id: number | null;
          college_name: string | null;
          course_name: string | null;
          course_code: string | null;
          course_desc: string | null;
          course_avg_difficulty: number | null;
          course_rev_tot: number | null;
          is_demo: boolean | null;
        };
        Relationships: [];
      };
      review_catalog: {
        Row: {
          id: number | null;
          author_name: string | null;
          author_avatar_url: string | null;
          author_id: string | null;
          student_id: string | null;
          course_id: number | null;
          course_name: string | null;
          course_type: string | null;
          review_title: string | null;
          review_body: string | null;
          review_date: string | null;
          review_tags: string[] | null;
          review_difficulty: number | null;
          review_workload: number | null;
          review_upvotes: number | null;
          is_demo: boolean | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      merge_courses: {
        Args: {
          source_course_ids: number[];
          merged_name: string;
          merged_code: string;
          merged_description: string;
        };
        Returns: number;
      };
      get_review_vote_states: {
        Args: { p_review_ids: number[] };
        Returns: { review_id: number; upvotes: number; voted: boolean; can_vote: boolean }[];
      };
      set_review_vote: {
        Args: { p_review_id: number; p_upvoted: boolean };
        Returns: { review_id: number; upvotes: number; voted: boolean; can_vote: boolean }[];
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      list_admin_accounts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          email: string | null;
          display_name: string | null;
          is_admin: boolean;
          created_at: string;
        }[];
      };
      review_course_request: {
        Args: { request_id: number; approve: boolean; prerequisite_course_ids: number[] };
        Returns: undefined;
      };
      set_account_admin: {
        Args: { target_user_id: string; make_admin: boolean };
        Returns: undefined;
      };
    };
    Enums: {
      course_request_status: "Pending" | "Approved" | "Denied";
    };
    CompositeTypes: Record<string, never>;
  };
};
