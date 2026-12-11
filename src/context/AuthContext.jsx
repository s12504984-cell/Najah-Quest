import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ApiError, isEntityId } from '../services/apiClient.js';
import { accounts } from '../services/resources.js';

const AuthContext = createContext(null);
const key = 'najahQuest.session.v1';

function readSession() {
  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    if (
      isEntityId(value?.userId) &&
      typeof value.signedInAt === 'string' &&
      new Date(value.signedInAt).toJSON() === value.signedInAt
    )
      return value;
  } catch {
    // يُزال النص غير القابل للقراءة بالطريقة نفسها التي تُزال بها الجلسة غير الصالحة.
  }
  saveSession(null);
  return null;
}

function saveSession(value) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    // تستمر الجلسة الحالية في الذاكرة عند حظر تخزين المتصفح.
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState('restoring');
  const restoration = useRef(null);

  useEffect(() => {
    const stored = readSession();
    if (!stored) {
      setStatus('guest');
      return;
    }
    const controller = new AbortController();
    restoration.current = controller;

    async function restore() {
      try {
        const account = await accounts.get(stored.userId, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!account.active) throw new ApiError('NOT_FOUND');
        setSession(stored);
        setStatus('signed-in');
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.code === 'NOT_FOUND') {
          saveSession(null);
          setStatus('guest');
          return;
        }
        setStatus('error');
      }
    }

    void restore();
    return () => controller.abort();
  }, []);

  async function signIn(accountId) {
    const account = await accounts.get(accountId);
    if (!account.active)
      throw new ApiError('VALIDATION', null, 'هذا الحساب التجريبي غير متاح.');
    restoration.current?.abort();
    const next = { userId: account.id, signedInAt: new Date().toISOString() };
    saveSession(next);
    setSession(next);
    setStatus('signed-in');
    return next;
  }

  function signOut() {
    restoration.current?.abort();
    saveSession(null);
    setSession(null);
    setStatus('guest');
  }

  return (
    <AuthContext.Provider value={{ session, status, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
