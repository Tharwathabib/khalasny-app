import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export default function TermsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isAr = i18n.language === "ar";

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Pressable style={s.backRow} onPress={() => router.back()}>
        <Text style={s.backArrow}>←</Text>
        <Text style={s.backText}>{t("common.back")}</Text>
      </Pressable>

      <Text style={s.title}>{isAr ? "شروط الاستخدام" : "Terms of Use"}</Text>
      <Text style={s.updated}>
        {isAr ? "آخر تحديث: يونيو 2026" : "Last updated: June 2026"}
      </Text>

      {isAr ? <TermsAr /> : <TermsEn />}
    </ScrollView>
  );
}

function TermsEn() {
  return (
    <View>
      <Section title="1. Acceptance">
        By creating a Khalasny account, you agree to these Terms. If you do not agree, do not use the platform.
      </Section>
      <Section title="2. The Platform">
        Khalasny is a marketplace. We connect customers with independent tradespeople. We are not a party to the service contract between customer and tasker and do not guarantee the quality of work.
      </Section>
      <Section title="3. Customer Responsibilities">
        • Provide accurate job descriptions and addresses{"\n"}
        • Be present or arrange access at the agreed time{"\n"}
        • Pay the agreed quoted price promptly{"\n"}
        • Treat taskers with respect
      </Section>
      <Section title="4. Tasker Responsibilities">
        • Maintain valid professional licences where required{"\n"}
        • Respond to booking requests within 30 minutes{"\n"}
        • Honour quoted prices once confirmed{"\n"}
        • Carry appropriate insurance for their trade
      </Section>
      <Section title="5. Commission & Payments">
        Khalasny charges a 10% commission on the quoted job price. Payments processed online are handled by Paymob. Cash payments are settled directly between customer and tasker; commission is deducted from the tasker's next payout.
      </Section>
      <Section title="6. Cancellations & Refunds">
        • Customer cancellations before tasker confirmation: full refund{"\n"}
        • Customer cancellations after confirmation: 10% cancellation fee{"\n"}
        • Tasker no-shows: full refund + tasker account review{"\n"}
        Refunds for online payments are processed within 5–10 business days.
      </Section>
      <Section title="7. Prohibited Conduct">
        You may not: use the platform for fraudulent purposes; circumvent the commission by arranging payment off-platform; harass other users; create multiple accounts to abuse promotions.
      </Section>
      <Section title="8. Limitation of Liability">
        To the maximum extent permitted by Egyptian law, Khalasny's liability is limited to the value of the disputed booking.
      </Section>
      <Section title="9. Governing Law">
        These Terms are governed by the laws of the Arab Republic of Egypt. Disputes shall be resolved in the courts of Cairo.
      </Section>
      <Section title="10. Contact">
        support@khalasny.com
      </Section>
    </View>
  );
}

function TermsAr() {
  return (
    <View>
      <Section title="١. القبول">
        بإنشاء حساب على خلصني، فأنت توافق على هذه الشروط. إذا كنت لا توافق، فلا تستخدم المنصة.
      </Section>
      <Section title="٢. المنصة">
        خلصني منصة وساطة. نربط العملاء بحرفيين مستقلين. نحن لسنا طرفًا في عقد الخدمة بين العميل والحرفي ولا نضمن جودة العمل.
      </Section>
      <Section title="٣. مسؤوليات العميل">
        • تقديم أوصاف دقيقة للعمل والعناوين{"\n"}
        • الحضور أو ترتيب الوصول في الوقت المتفق عليه{"\n"}
        • سداد السعر المقتبَس المتفق عليه في الوقت المناسب{"\n"}
        • معاملة الحرفيين باحترام
      </Section>
      <Section title="٤. مسؤوليات الحرفي">
        • الحفاظ على تراخيص مهنية سارية عند الاقتضاء{"\n"}
        • الرد على طلبات الحجز في غضون 30 دقيقة{"\n"}
        • الالتزام بالأسعار المقتبَسة بعد التأكيد{"\n"}
        • الحصول على تأمين مناسب لمهنته
      </Section>
      <Section title="٥. العمولة والمدفوعات">
        تفرض خلصني عمولة بنسبة 10% على سعر العمل المقتبَس. تُعالَج المدفوعات الإلكترونية عبر باي موب. تُسوَّى المدفوعات النقدية مباشرةً بين العميل والحرفي؛ وتُخصَم العمولة من الدفعة التالية للحرفي.
      </Section>
      <Section title="٦. الإلغاء والاسترداد">
        • إلغاء العميل قبل تأكيد الحرفي: استرداد كامل{"\n"}
        • إلغاء العميل بعد التأكيد: رسوم إلغاء 10%{"\n"}
        • عدم حضور الحرفي: استرداد كامل + مراجعة حساب الحرفي{"\n"}
        تُعالَج المبالغ المستردّة للمدفوعات الإلكترونية خلال 5–10 أيام عمل.
      </Section>
      <Section title="٧. السلوك المحظور">
        لا يجوز لك: استخدام المنصة لأغراض احتيالية؛ أو التحايل على العمولة بترتيب الدفع خارج المنصة؛ أو مضايقة المستخدمين الآخرين؛ أو إنشاء حسابات متعددة لإساءة استخدام العروض الترويجية.
      </Section>
      <Section title="٨. تحديد المسؤولية">
        إلى الحد الأقصى المسموح به بموجب القانون المصري، تقتصر مسؤولية خلصني على قيمة الحجز المتنازَع عليه.
      </Section>
      <Section title="٩. القانون الحاكم">
        تخضع هذه الشروط لقوانين جمهورية مصر العربية. تُحسَم النزاعات في محاكم القاهرة.
      </Section>
      <Section title="١٠. التواصل">
        support@khalasny.com
      </Section>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      <Text style={s.sectionBody}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  content: { paddingHorizontal: 20, paddingBottom: 48 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 56, paddingBottom: 20 },
  backArrow: { fontSize: 20, color: "#1976D2" },
  backText: { fontSize: 15, color: "#1976D2", fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "700", color: "#111", marginBottom: 4 },
  updated: { fontSize: 12, color: "#888", marginBottom: 24 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#111", marginBottom: 6 },
  sectionBody: { fontSize: 14, color: "#444", lineHeight: 22 },
});
