import { useEffect, useState } from 'react';

// يقرأ القيمة المحفوظة بالمتصفح، وإذا ما في قيمة (أو كانت تالفة) بيرجّع القيمة الأولية
function readSaved(key, initialValue) {
  try {
    const saved = localStorage.getItem(key);
    if (saved === null) {
      return initialValue;
    }
    return JSON.parse(saved);
  } catch {
    return initialValue;
  }
}

// Custom Hook: مثل useState بالزبط، بس القيمة بتنحفظ بالمتصفح وما بتضيع بعد الـ refresh
// كل المفاتيح بتبلش بـ "najah." عشان نعرف نمسحها بسهولة
function useLocalStorage(key, initialValue) {
  const storageKey = 'najah.' + key;
  const [value, setValue] = useState(readSaved(storageKey, initialValue));

  // كل ما تتغير القيمة، بنحفظها
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(value));
  }, [storageKey, value]);

  return [value, setValue];
}

export default useLocalStorage;
