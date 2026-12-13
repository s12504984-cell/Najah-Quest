import { useEffect, useState } from 'react';

// Custom Hook: يجيب بيانات JSON من الـ Mock API (مجلد public/mock)
// يرجّع: data (البيانات) / loading (جاري التحميل) / error (رسالة الخطأ) / reload (إعادة المحاولة)
function useFetch(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // كل ما يزيد، بنجيب البيانات من جديد

  // useEffect: الجلب بيصير بعد العرض، ومرة جديدة كل ما يتغير path أو attempt
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('/' + path);
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [path, attempt]);

  // زر "إعادة المحاولة"
  function reload() {
    setAttempt((previous) => previous + 1);
  }

  return { data, loading, error, reload };
}

export default useFetch;
