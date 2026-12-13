// البيانات نفسها صارت بالـ Mock API: public/mock/skills.json
// هون بس دالة مساعدة تجهّز تفاصيل المهارة المختارة

// تفاصيل عامة لأي مهارة ما إلها تفاصيل خاصة بـ SKILL_DETAILS
export function getDetails(skillDetails, skill, tierLevel, status) {
  if (skillDetails[skill.id]) return skillDetails[skill.id];
  const isLocked = status === 'locked';
  return {
    subtitle: 'المستوى ' + tierLevel + ' • شجرة المهارات',
    description:
      'مهارة ضمن مسار التطور التقني. أكمل المتطلبات السابقة لرفع مستواها وكسب نقاط الخبرة.',
    requirements: [
      {
        text: isLocked
          ? skill.lockNote || 'إكمال مهارات المستوى السابق'
          : 'إكمال مهارات المستوى السابق',
        done: !isLocked,
      },
    ],
    boosts: [],
    costSp: skill.sp || 0,
  };
}
