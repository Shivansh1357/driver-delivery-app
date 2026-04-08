export type DeliveryStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed';

export interface Database {
  public: {
    Tables: {
      drivers: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          phone_verified: boolean;
          avatar_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          phone?: string | null;
          phone_verified?: boolean;
          avatar_url?: string | null;
          is_active?: boolean;
        };
        Update: {
          full_name?: string;
          phone?: string | null;
          phone_verified?: boolean;
          avatar_url?: string | null;
          is_active?: boolean;
        };
      };
      deliveries: {
        Row: {
          id: string;
          order_id: string;
          driver_id: string | null;
          customer_name: string;
          customer_phone: string | null;
          address: string;
          latitude: number;
          longitude: number;
          status: DeliveryStatus;
          notes: string | null;
          estimated_delivery_at: string | null;
          delivered_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          driver_id?: string | null;
          customer_name: string;
          customer_phone?: string | null;
          address: string;
          latitude: number;
          longitude: number;
          status?: DeliveryStatus;
          notes?: string | null;
          estimated_delivery_at?: string | null;
        };
        Update: {
          status?: DeliveryStatus;
          notes?: string | null;
          estimated_delivery_at?: string | null;
          delivered_at?: string | null;
        };
      };
      push_tokens: {
        Row: {
          id: string;
          driver_id: string;
          expo_push_token: string;
          device_type: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          driver_id: string;
          expo_push_token: string;
          device_type?: string;
          is_active?: boolean;
        };
        Update: {
          is_active?: boolean;
        };
      };
    };
    Functions: {
      seed_demo_deliveries: {
        Args: { target_driver_id: string };
        Returns: void;
      };
    };
  };
}

export type Driver = Database['public']['Tables']['drivers']['Row'];
export type Delivery = Database['public']['Tables']['deliveries']['Row'];
export type PushToken = Database['public']['Tables']['push_tokens']['Row'];
