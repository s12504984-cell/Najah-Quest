// يعرض الكسور مثل "4.0 / 5" بالترتيب الصحيح داخل النص العربي
// (بدونها المتصفح يقلبها إلى "5 / 4.0" بسبب الاتجاه من اليمين لليسار)
export default function LtrNumbers({ text }) {
  const parts = String(text).split(/(\d[\d.,]*\s*\/\s*\d[\d.,]*)/);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr">
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}
