// يجمع رقم معيّن من كل عنصر بالقائمة
// مثال: sumBy(courses, (course) => course.credits) ← مجموع الساعات
function sumBy(list, getValue) {
  let total = 0;
  for (const item of list) {
    total = total + getValue(item);
  }
  return total;
}

export default sumBy;
