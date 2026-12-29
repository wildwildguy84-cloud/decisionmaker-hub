// /en integration sample: survey first, login only when saving.
// troubleinkorea project. Publishable key is public; RLS protects data. Never put secret key here.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabase = createClient('https://bzguxdlctjrzzsefoxwy.supabase.co', 'sb_publishable_-t_BtF4SyZx1S9UZJ98mZA_7Qn9mx-L');

// Call when user taps "Save & reuse later" after finishing the survey.
export async function saveSurvey(kind, payload) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const email = prompt('Enter your email to save. We will send you a sign-in link — no password.');
    if (!email) return { saved: false, reason: 'cancelled' };
    localStorage.setItem('pending-save', JSON.stringify({ kind, payload }));
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: 'https://decisionmaker.kr/en/' },
    });
    if (error) throw error;
    alert('Check your email for the sign-in link.');
    return { saved: false, reason: 'magic-link-sent' };
  }
  const { error } = await supabase.from('survey_saves')
    .insert({ user_id: session.user.id, kind, payload });
  if (error) throw error;
  return { saved: true };
}

// Call on /en load: finish a pending save after magic-link login.
export async function resumePendingSave() {
  const raw = localStorage.getItem('pending-save');
  if (!raw) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { kind, payload } = JSON.parse(raw);
  await supabase.from('survey_saves').insert({ user_id: session.user.id, kind, payload });
  localStorage.removeItem('pending-save');
}
