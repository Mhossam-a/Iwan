# إيوان | Iwan

ثيم هادي للعين لواجهة ERPNext Desk v16، عربي من الأول.

A calm, Arabic-first Desk theme for ERPNext v16.

## اللي فيه / What it does

**النسخة 0.2.0**

- **ERPNext كله بألوان إيوان، فاتح وغامق:** الرمادي بقى حجر بارد هادي، والصفحة أبيض مكسور بدل الأبيض الصريح، والأزرار الأساسية لازوردي. التباين محسوب ومطابق لـFrappe نفسه في كل درجة. وكل ده متغيرات ألوان بس، فمفيش حاجة بتتحرك أو تختفي.
- **جزء الشركة:** شكل تطبيق Company Indicator (الشارة، ومبدّل الشركات، وبانر «شركة المستند») بألوان إيوان، ولون الشركة في الدائرة بس علشان الاسم يفضل مقروء.
- **الحسابات:** 5 أرقام (فواتير مبيعات ومشتريات متأخرة، ومعاملات بنكية غير مسوّاة، وقيود ومدفوعات مسودة)، و9 قوائم، و17 تقرير في 5 مجموعات: القوائم المالية، ودفاتر الأستاذ، والذمم، والسجلات والربح، والبنك.

- **صفحة إيوان** (`/desk/iwan`)، وليها أيقونة في شاشة التطبيقات جنب ERPNext:
  - **Dock بالأسماء** للمبيعات والمشتريات والمخزون والحسابات والأصول والمشاريع.
  - **«محتاج متابعة»:** أرقام حقيقية لشركة الجلسة، زي الفواتير المتأخرة والأوامر اللي مستنية تسليم أو استلام والمسودات. الضغط على الرقم بيفتح القائمة متفلترة. لو رقم ماوصلش، بيظهر «الرقم غير متاح» مش صفر.
  - **القوائم والتقارير** بتاعة كل وحدة، وزرار «جديد» بيظهر بس لو حسابك يقدر ينشئ المستند.
  - **بحث** في القوائم والتقارير، و**آخر ما فتحته**.
  - لون التمييز (لازوردي، جوزي، رصاصي)، والوضع الفاتح والغامق، وحركة بسيطة بتقف لو الجهاز طالب تقليل الحركة.

**الأمان:** مفيش DocTypes، ولا أحداث على المستندات، ولا مهام مجدولة. الصفحة بتعدّ المستندات اللي حسابك يقدر يشوفها بس (`frappe.db.count`)، زي ما القائمة نفسها بتعمل، ومابتكتبش أي حاجة.

معاينة الصفحة ببيانات وهمية: [`design/iwan-page-preview.html`](design/iwan-page-preview.html). وباقي التصميم في [`design/`](design/README.md).

Iwan 0.1.0 adds its own Desk page (`/desk/iwan`, on the apps screen): a labelled module dock, live "needs attention" counts for the session company, each module's lists and reports, search and recently opened. It only counts documents the user can already see and never writes data.

## التثبيت / Install

**على موقع اختبار الأول، مش على موقع الشغل.**

Frappe Cloud: Bench Group ‹ Apps ‹ Add App ‹ GitHub ‹ `Mhossam-a/Iwan`، الفرع `main` ‹ Deploy، وبعدين Site ‹ Apps ‹ Install App ‹ Iwan.

```bash
bench get-app https://github.com/Mhossam-a/Iwan --branch main
bench --site <site> install-app iwan
bench build --app iwan
```

## الإيقاف / Turning it off

- على المتصفح ده بس: زوّد `?iwan=off` في آخر أي رابط في Desk. علشان يرجع: `?iwan=on`.
- على الموقع كله: Uninstall App. مفيش بيانات تتمسح، لأن التطبيق مش بيحفظ حاجة.
