import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
    private supabase: SupabaseClient;

    constructor() {
        const url = (import.meta as any).env?.VITE_SUPABASE_URL ?? '';
        const key = (import.meta as any).env?.VITE_SUPABASE_KEY ?? '';
        this.supabase = createClient(url, key);
    }

    get client(): SupabaseClient {
        return this.supabase;
    }
}
