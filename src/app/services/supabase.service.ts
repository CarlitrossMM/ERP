import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
    private supabase: SupabaseClient;

    constructor() {
        const url = (import.meta as any).env?.VITE_SUPABASE_URL ?? 'https://pcekgyeouskwzxpewaok.supabase.co';
        const key = (import.meta as any).env?.VITE_SUPABASE_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjZWtneWVvdXNrd3p4cGV3YW9rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0ODE4MzMsImV4cCI6MjA5MDA1NzgzM30.xeMzDgyJWXWDNqApT6ZhL_nzvEuHDIaLAEoG8vt7Mxo';
        this.supabase = createClient(url, key);
    }

    get client(): SupabaseClient {
        return this.supabase;
    }
}
