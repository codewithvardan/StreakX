
import { supabase } from "./supabase";

// Register a new user
export async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    });

    if (error) throw error;

    return data;
}

// Login an existing user
export async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) throw error;

    return data;
}

// Logout the current user
export async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
}

// Get the current logged-in user
export async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    return data.user;
}
