import { SITE_URL, BRAND_NAME_AR, BRAND_NAME_EN } from "@/lib/config/site";

/**
 * Checks if the request's Accept header prefers or requests text/markdown
 */
export function isMarkdownRequested(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  // Match text/markdown, but ensure it's not explicitly rejected (q=0)
  const parts = acceptHeader.split(",").map((p) => p.trim().toLowerCase());
  for (const part of parts) {
    if (part.startsWith("text/markdown")) {
      if (part.includes("q=0") && !part.includes("q=0.")) {
        return false;
      }
      return true;
    }
  }
  return false;
}

/**
 * Estimates token count for markdown text (approx. 4 chars per token)
 */
export function estimateMarkdownTokens(content: string): number {
  if (!content) return 0;
  return Math.ceil(content.length / 4);
}

/**
 * Generates structured markdown representation for core public pages
 */
export function getMarkdownForRoute(pathname: string): string | null {
  const normalized = pathname === "" ? "/" : pathname.replace(/\/$/, "") || "/";

  switch (normalized) {
    case "/":
      return `# ${BRAND_NAME_AR} (${BRAND_NAME_EN})
> المنصة السحابية المتقدمة لإدارة العيادات والمراكز الطبية التخصصية وسجلات الرعاية الأسرية.

- **الموقع الرسمي:** ${SITE_URL}
- **حالة الخدمة:** تعمل بكفاءة (Production Ready)
- **الخصوصية والامتثال:** عزل تام للبيانات الطبية (PostgreSQL Row Level Security - Default Deny). لا يتم تدريب الذكاء الاصطناعي على البيانات السريرية نهائياً (\`ai-train=no\`).

---

## 1. الأقسام والميزات الرئيسية

### عيادات الأطباء والمراكز المتخصصة (Clinic SaaS)
- **إدارة قائمة الانتظار الحية (Live Queue):** شاشة استقبال ذكية، تنبيهات التخطي، أولوية الحالات الحرجة، وشاشة عرض صالة الانتظار التلفزيونية (\`/queue/tv\`).
- **11 تخصصاً طبياً معتمداً:**
  1. الأطفال وحديثي الولادة (Pediatrics - WHO Growth Standards & MOH Vaccinations)
  2. التغذية العلاجية (Clinical Nutrition & Energy Plans)
  3. أمراض القلب والأوعية الدموية (Cardiology - CHA2DS2-VASc, HAS-BLED, SCORE2)
  4. النساء والتوليد (Obstetrics & Gynecology - Hadlock, Naegele, AFI)
  5. الأمراض الجلدية (Dermatology - PASI, DLQI, Isotretinoin)
  6. طب وجراحة الأسنان (Dental - FDI ISO 3950, WHO DMFT, BSP BPE)
  7. الطب النفسي (Psychiatry - PHQ-9, GAD-7, MSE)
  8. طب وجراحة العيون (Ophthalmology - SRK/T IOL, IOP, Refraction)
  9. العلاج الطبيعي والتأهيل (Physiotherapy - ODI, QuickDASH, AAOS ROM)
  10. الأنف والأذن والحنجرة (ENT - PTA4, HINTS stroke triage, Friedman)
  11. الطب العام والباطنة (General Practice - ADA T2D, KDIGO CKD)
- **الروشتة الإلكترونية المعتمدة:** طباعة A4/A5 فورية برمز استجابة سريعة (QR) مؤمن مشفر ضد التزوير مع صفحة تحقق للصيدليات (\`/share/rx/[token]\`).
- **الفوترة والمدفوعات الإقليمية:** دعم الدفع النقدي، نقاط البيع، والمحافظ الإلكترونية وبوابات الدفع (Paymob, Fawry, InstaPay).

### الفضاء الصحي العائلي (Family Health Vault)
- **ملف صحي متكامل للأسرة:** قياسات حيوية، سجل التطعيمات، سجل الأدوية والزيارات، وخزنة مستندات سريرية مشفرة.
- **بطاقة الطوارئ الرقمية (Emergency ID):** فصيلة الدم، أرقام الاتصال العاجلة، والأرقام الوطنية للإسعاف (\`123\`).
- **تقرير طبي ثنائي اللغة (Bilingual Doctor Report):** معايير HL7 FHIR IPS مع روابط مشاركة مؤمنة تنتهي صلاحيتها تلقائياً.

---

## 2. روابط الاكتشاف للوكلاء الأذكياء (Agent Discovery)
- **كتالوج واجهات البرمجة (API Catalog):** \`${SITE_URL}/.well-known/api-catalog\`
- **كتالوج الموارد الذكية (ARD Manifest):** \`${SITE_URL}/.well-known/ai-catalog.json\`
- **مواصفات بطاقة خادم MCP:** \`${SITE_URL}/.well-known/mcp/server-card.json\`
- **فهرس مهارات الوكلاء (Agent Skills):** \`${SITE_URL}/.well-known/agent-skills/index.json\`
- **مصادقة الوكلاء (Auth.md):** \`${SITE_URL}/auth.md\`
- **مواصفات OpenAPI 3.0:** \`${SITE_URL}/openapi.json\`
- **ملخص النموذج اللغوي:** \`${SITE_URL}/llms.txt\`
`;

    case "/services":
      return `# خدمات المنصة والقدرات السريرية — ${BRAND_NAME_EN}

تقدم المنصة حزمة متكاملة من الخدمات السريرية والإدارية الموجهة للمؤسسات الطبية والكوادر الصحية.

## 1. محركات الحساب السريري المتطورة (Clinical Scoring Engines)
- **طب الأطفال:** حساب المئين والانحراف المعياري لنمو الأطفال (WHO Child Growth Standards) وجداول التطعيمات الإلزامية لوزارة الصحة المصرية.
- **القلب والأوعية الدموية:** حاسبة مخاطر الجلطات (CHA2DS2-VASc)، مخاطر النزيف (HAS-BLED)، وتقدير المخاطر القلبية لعشر سنوات (SCORE2).
- **أمراض الكلى والسكري:** تقييم مخاطر السكري (ADA 2024) وخريطة اعتلال الكلى المزمن (KDIGO 2023 Heat Map).
- **العلاج الطبيعي:** مقياس العجز القطني (ODI) ومسح الإعاقة للطرف العلوي (QuickDASH).

## 2. خادم سياق النماذج (Model Context Protocol - MCP)
- نقطة الاتصال: \`${SITE_URL}/mcp\`
- بطاقة الخادم: \`${SITE_URL}/.well-known/mcp/server-card.json\`
- الأدوات المتاحة: البحث في الأدلة السريرية، الاستعلام عن التطعيمات، والتحقق من الروشتات الرقمية.
`;

    case "/faq":
      return `# الأسئلة الشائعة — ${BRAND_NAME_EN}

### هل يتم استخدام بيانات المرضى في تدريب الذكاء الاصطناعي؟
**قطعاً لا.** تنص سياسة الأمان واللوائح السريرية للمنصة (\`Content-Signal: ai-train=no\`) على منع استخدام السجلات السريرية أو بيانات المرضى في تدريب نماذج الذكاء الاصطناعي بأي شكل من الأشكال.

### كيف يتم التحقق من صحة الروشتات المطبوعة؟
تحتوي كل روشتة على رمز QR تفاعلي مشفر برمز تحقق رقمي فريد وتوقيع تدقيق مشفر، يمكن للصيدلي مسحه للتحقق الفوري عبر بوابة \`/share/rx/[token]\`.

### ما هي شروط الانضمام للعيادات؟
الاشتراك متاح عبر الدعوات المعتمدة فقط (\`Invitation Only\`) من خلال إدارة المنصة لضمان الامتثال الطبي وتوثيق تراخيص مزاولة المهنة.
`;

    case "/privacy":
      return `# سياسة الخصوصية وأمان البيانات — ${BRAND_NAME_EN}

- **مبدأ العزل التام (Multi-Tenant Isolation):** يتم تطبيق سياسات Row Level Security على مستوى قاعدة البيانات PostgreSQL لجميع الجداول.
- **حظر الوصول الإداري للبيانات السريرية:** لا يملك مدير المنصة (\`platform_admin\`) أو موظف الاستقبال (\`receptionist\`) أي صلاحية لقراءة التشخيصات أو الملاحظات الطبية.
- **حماية الملكية وعدم التدريب:** \`ai-train=no, search=yes, ai-input=no\` معلنة في robots.txt ومطبقة في ترويسات الاستجابة.
- **سجل تدقيق غير قابل للتعديل (Immutable Audit Log):** يتم توثيق أي فتح لسجل مريض أو إجراء إداري بصورة فورية.
`;

    case "/terms":
      return `# الشروط والأحكام — ${BRAND_NAME_EN}

- منصة **بصحة (Bseha)** هي نظام سحابي لإدارة السجلات والعيادات الطبية للأطباء المرخصين والمراكز الطبية المعتمدة.
- الحسابات الطبية مخصصة للمهنيين المرخصين ولا تغني عن الاستشارة السريرية المباشرة في حالات الطوارئ القصوى.
- الحذف يتم بنظام الأرشفة الآمنة (\`archived_at\`) حفاظاً على السجل التاريخي للمريض ولأغراض الامتثال القانوني.
`;

    default:
      return null;
  }
}
