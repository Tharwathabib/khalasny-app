import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export default function PrivacyPolicyScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isAr = i18n.language === "ar";

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Pressable style={s.backRow} onPress={() => router.back()}>
        <Text style={s.backArrow}>←</Text>
        <Text style={s.backText}>{t("common.back")}</Text>
      </Pressable>

      <Text style={s.title}>{isAr ? "سياسة الخصوصية" : "Privacy Policy"}</Text>
      <Text style={s.updated}>
        {isAr ? "آخر تحديث: يونيو 2026" : "Last updated: June 2026"}
      </Text>

      {isAr ? <PrivacyAr /> : <PrivacyEn />}
    </ScrollView>
  );
}

function PrivacyEn() {
  return (
    <View>
      <Section title="1. Who We Are">
        Khalasny ("we," "our," "us") is a home-services marketplace connecting customers in Egypt with verified tradespeople (plumbers, electricians, carpenters, cleaners, AC technicians, and painters).
      </Section>
      <Section title="2. Data We Collect">
        • Phone number (used as your login identifier){"\n"}
        • Full name and role (customer or tasker){"\n"}
        • Job descriptions, addresses, and booking history{"\n"}
        • Push notification tokens (Expo){"\n"}
        • Payment transaction references (we do not store card numbers)
      </Section>
      <Section title="3. How We Use Your Data">
        • To create and manage your account{"\n"}
        • To match customers with taskers and process bookings{"\n"}
        • To send booking status notifications via SMS and push{"\n"}
        • To process payments through Paymob (PCI-compliant){"\n"}
        • To improve the platform through aggregated, anonymised analytics
      </Section>
      <Section title="4. Data Sharing">
        We share data only with:{"\n"}
        • Paymob — for payment processing{"\n"}
        • AWS — for hosting and storage (data stored in the Middle East region){"\n"}
        • SMS provider — to deliver OTP and notification messages{"\n"}
        We never sell your personal data.
      </Section>
      <Section title="5. Data Retention">
        We retain your account data for as long as your account is active, plus 3 years for legal compliance. Booking records are kept for 7 years per Egyptian commercial law.
      </Section>
      <Section title="6. Your Rights">
        You may request access to, correction of, or deletion of your personal data by contacting privacy@khalasny.com. We will respond within 30 days.
      </Section>
      <Section title="7. Security">
        All data is encrypted in transit (TLS 1.2+) and at rest (AES-256). Secrets are managed via AWS Secrets Manager. We conduct regular security reviews.
      </Section>
      <Section title="8. Changes">
        We will notify you of material changes to this policy via the app before they take effect.
      </Section>
      <Section title="9. Contact">
        privacy@khalasny.com{"\n"}Khalasny, Cairo, Egypt
      </Section>
    </View>
  );
}

function PrivacyAr() {
  return (
    <View>
      <Section title="١. من نحن">
        خلصني هي منصة خدمات منزلية تربط العملاء في مصر بحرفيين موثّقين (سباكون وكهربائيون ونجارون وعمال نظافة وفنيو تكييف ودهانات).
      </Section>
      <Section title="٢. البيانات التي نجمعها">
        • رقم الهاتف (يُستخدم معرّفًا لتسجيل الدخول){"\n"}
        • الاسم الكامل والدور (عميل أو حرفي){"\n"}
        • أوصاف الأعمال والعناوين وسجل الحجوزات{"\n"}
        • رموز إشعارات الدفع (Expo){"\n"}
        • مراجع معاملات الدفع (لا نحتفظ بأرقام البطاقات)
      </Section>
      <Section title="٣. كيف نستخدم بياناتك">
        • لإنشاء حسابك وإدارته{"\n"}
        • لمطابقة العملاء مع الحرفيين ومعالجة الحجوزات{"\n"}
        • لإرسال إشعارات حالة الحجز عبر الرسائل القصيرة والإشعارات الفورية{"\n"}
        • لمعالجة المدفوعات عبر باي موب (متوافق مع معيار PCI){"\n"}
        • لتحسين المنصة من خلال تحليلات مجمّعة ومجهولة الهوية
      </Section>
      <Section title="٤. مشاركة البيانات">
        نشارك البيانات فقط مع:{"\n"}
        • باي موب — لمعالجة المدفوعات{"\n"}
        • AWS — للاستضافة والتخزين (البيانات مخزّنة في منطقة الشرق الأوسط){"\n"}
        • مزوّد الرسائل القصيرة — لتسليم رموز التحقق والإشعارات{"\n"}
        لا نبيع بياناتك الشخصية أبدًا.
      </Section>
      <Section title="٥. الاحتفاظ بالبيانات">
        نحتفظ ببيانات حسابك طوال فترة نشاطه، بالإضافة إلى 3 سنوات للامتثال القانوني. تُحتفظ بسجلات الحجوزات لمدة 7 سنوات وفقًا للقانون التجاري المصري.
      </Section>
      <Section title="٦. حقوقك">
        يمكنك طلب الوصول إلى بياناتك الشخصية أو تصحيحها أو حذفها عبر التواصل مع privacy@khalasny.com. سنردّ في غضون 30 يومًا.
      </Section>
      <Section title="٧. الأمان">
        جميع البيانات مشفّرة أثناء النقل (TLS 1.2+) وعند التخزين (AES-256). تُدار الأسرار عبر AWS Secrets Manager. نُجري مراجعات أمنية دورية.
      </Section>
      <Section title="٨. التغييرات">
        سنُعلمك بأي تغييرات جوهرية على هذه السياسة عبر التطبيق قبل سريانها.
      </Section>
      <Section title="٩. التواصل">
        privacy@khalasny.com{"\n"}خلصني، القاهرة، مصر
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
