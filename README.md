# إيوان | Iwan

ثيم هادي للعين لواجهة ERPNext Desk v16، عربي من الأول.

A calm, Arabic-first Desk theme for ERPNext v16.

## اللي فيه / What it does

**النسخة 0.4.1: إصلاح جدول الصفوف في Frappe v16**

- **المشكلة:** لو وسّعت عمود في جدول الصفوف (زي أصناف الفاتورة) بسحب حافته، وبعدين ضفت صفوف قبل ما تحفظ، أعمدة الصفوف الجديدة بتطلع مش على خط العناوين والصفوف اللي فوقها، وكأن الخانات داخلة في بعض. بعد الحفظ بترجع مظبوطة.
- **السبب:** ده عيب في Frappe v16 نفسه، وموجود كمان في develop، ومش من إيوان. Frappe بيرسم كل خانة بـ`flex: 1 0`، يعني الخانات بتتقاسم المساحة الفاضية. لكن وانت بتسحب الحافة، Frappe بيحط `flex: 0 0` على الخانات الموجودة بس، فالصفوف اللي بتتضاف بعدها بتتقاسم المساحة بطريقة تانية.
- **الإصلاح:** كل خانات البيانات بتتقاسم المساحة بنفس الطريقة، زي ما Frappe بيرسمها بعد الحفظ بالظبط. العرض اللي سحبته بيتحفظ ويتستخدم عادي. لما مفيش توسيع، الشكل نفس شكل Frappe بالبيكسل.
- الإصلاح في [design/src/iwan-frappe-fixes.css](design/src/iwan-frappe-fixes.css)، وده المكان الوحيد اللي إيوان بيغيّر فيه مقاس أي حاجة. `?iwan=off` بيقفله مع باقي إيوان، علشان تقارن بـFrappe من غيره.
- [check_layout_safety.py](design/tools/check_layout_safety.py) بيوقف أي نسخة فيها قاعدة بتغيّر مقاس أو مكان حاجة في ERPNext، إلا الإصلاحات المكتوبة باسمها في القائمة.
- [grid_test.py](design/tools/grid_test.py) بيبني صفحة تجربة لجدول الصفوف بـCSS بتاع Frappe الأصلي، بعد ما يتجمّع من الكود المصدري. الصور: [قبل](design/screenshots/grid-widen-before.jpg)، [بعد](design/screenshots/grid-widen-after.jpg).

**النسخة 0.4.0: إعدادات مساحات العمل وصفحة إيوان**

في إيوان ‹ الإعدادات:
- **كروت مساحات العمل:** «بارزة» (ظل خفيف بيرفع الاختصارات وكروت الأرقام والرسوم عن الصفحة) أو «مسطّحة» زي ERPNext.
- **لون مساحات العمل:** «ملوّنة» (الأرقام بلون إيوان وشريط على جنب الكارت، وعناوين أعمدة الروابط، والاختصار اللي عليه الماوس) أو «من غير لون».
- **صفحة إيوان:** تختار الوحدات اللي تظهر في الـDock (لازم واحدة على الأقل)، وتقدر تخفي أرقام «محتاج متابعة»، وساعتها الصفحة مابتعدّش أي حاجة.
- المعاينة فيها كروت مساحة عمل حقيقية، بنفس كلاسات Desk.

كل ده ألوان وظلال وإطارات بس: مفيش مقاس أو مسافة بتتغير، فمفيش كارت بيتحرك. ولو حد مختار لون لكارت رقم في ERPNext، لونه بيفضل زي ما هو.

إصلاح: **الكلام الباهت** (عنوان كارت الرقم، والـplaceholder، وعناوين المجموعات في القائمة الجانبية) تباينه 4.17:1 في ERPNext نفسه، أقل من 4.5. إيوان بيخليه 4.85:1 على الأقل في كل الخلفيات، فاتح وغامق.

**النسخة 0.3.0: الإعدادات**

افتح إيوان ‹ **الإعدادات** (أو `/desk/iwan/settings`). كل اختيار بيتطبّق على ERPNext كله في نفس اللحظة:

- **تشغيل وإيقاف الثيم.**
- **اللون الأساسي:** لازوردي، أزرق بترولي، نحاسي، جوزي، كهرماني، جرافيت، أو **لونك**. أي لون بيتظبط لوحده علشان الكلام عليه يفضل مقروء (5:1 على الأقل في الفاتح، و7.5:1 في الغامق)، وكل لون ليه نسخة غامقة.
- **الخلفيات:** حجر بارد، أو رملي دافي، أو رمادي ERPNext الأصلي. الاتنين الأولانيين ليهم نفس تباين ERPNext (الفرق أقل من 1.1%).
- **كمية اللون:** «هادي» (الأزرار والروابط) أو «واضح» (وكمان القائمة الجانبية والصفحة اللي إنت فيها ومربعات الاختيار).
- **فاتح ولا غامق:** بيفتح اختيار ERPNext نفسه (فاتح، غامق، تلقائي).
- معاينة حيّة، فيها أرقام التباين في الفاتح والغامق.

الإعدادات محفوظة في المتصفح ده لحسابك، ومفيش أي حاجة بتتكتب في ERPNext.

إصلاحات في 0.3.0:
- **روابط ERPNext بقت مقروءة:** أزرق الروابط الأصلي 3.4:1 على الأبيض، أقل من حد 4.5:1. إيوان بيلوّنها بلون مقروء (6:1 على الأقل).
- **الترجمة:** خمس كلمات زي «Reports» و«Sales» كانت بتغيّر ترجمة ERPNext نفسها في كل مكان. دلوقتي كل ترجمة إيوان محصورة في إيوان بس (context "Iwan").

**النسخة 0.2.0**

- **ERPNext كله بألوان إيوان، فاتح وغامق:** الرمادي بقى حجر بارد هادي، والصفحة أبيض مكسور بدل الأبيض الصريح، والأزرار الأساسية لازوردي. التباين محسوب ومطابق لـFrappe نفسه في كل درجة. وكل ده متغيرات ألوان بس، فمفيش حاجة بتتحرك أو تختفي.
- **جزء الشركة:** شكل تطبيق Company Indicator (الشارة، ومبدّل الشركات، وبانر «شركة المستند») بألوان إيوان، ولون الشركة في الدائرة بس علشان الاسم يفضل مقروء.
- **الحسابات:** 5 أرقام (فواتير مبيعات ومشتريات متأخرة، ومعاملات بنكية غير مسوّاة، وقيود ومدفوعات مسودة)، و9 قوائم، و17 تقرير في 5 مجموعات: القوائم المالية، ودفاتر الأستاذ، والذمم، والسجلات والربح، والبنك.

- **صفحة إيوان** (`/desk/iwan`)، وليها أيقونة في شاشة التطبيقات جنب ERPNext:
  - **Dock بالأسماء** للمبيعات والمشتريات والمخزون والحسابات والأصول والمشاريع.
  - **«محتاج متابعة»:** أرقام حقيقية لشركة الجلسة، زي الفواتير المتأخرة والأوامر اللي مستنية تسليم أو استلام والمسودات. الضغط على الرقم بيفتح القائمة متفلترة. لو رقم ماوصلش، بيظهر «الرقم غير متاح» مش صفر.
  - **القوائم والتقارير** بتاعة كل وحدة، وزرار «جديد» بيظهر بس لو حسابك يقدر ينشئ المستند.
  - **بحث** في القوائم والتقارير، و**آخر ما فتحته**.
  - الوضع الفاتح والغامق، وحركة بسيطة بتقف لو الجهاز طالب تقليل الحركة.

**الأمان:** مفيش DocTypes، ولا أحداث على المستندات، ولا مهام مجدولة. الصفحة بتعدّ المستندات اللي حسابك يقدر يشوفها بس (`frappe.db.count`)، زي ما القائمة نفسها بتعمل، ومابتكتبش أي حاجة.

معاينة الصفحة ببيانات وهمية: [`design/iwan-page-preview.html`](design/iwan-page-preview.html). وباقي التصميم في [`design/`](design/README.md).

Iwan 0.4.1 fixes a Frappe v16 child-table bug: after a column is widened by dragging its edge, rows added before saving no longer line up with the heading (grid.js sets flex 0 0 on existing cells while grid_row.js draws new ones with flex 1 0; also in develop). Every data cell now shares spare width as after a save. It is Iwan's only layout rule, listed in design/tools/check_layout_safety.py; design/tools/grid_test.py builds a test page from Frappe's own compiled CSS. Iwan 0.4.0 adds workspace settings (raised or flat cards; coloured or grey numbers, link headings and shortcuts), Iwan page settings (which modules show; needs-attention numbers on or off) and readable muted text (Frappe's ink-gray-5 is 4.17:1). Iwan 0.3.0 adds Settings (Iwan > Settings): on/off, six accents or any colour (auto-adjusted for contrast), cool/warm/Frappe greys, calm or clear colour, and Desk's own light/dark switch. Saved per browser; nothing is written to ERPNext. All Iwan translations now carry the context "Iwan" so they never change Frappe or ERPNext wording.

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

- على المتصفح ده بس: إيوان ‹ الإعدادات ‹ «ثيم إيوان»، أو زوّد `?iwan=off` في آخر أي رابط في Desk. علشان يرجع: `?iwan=on`.
- على الموقع كله: Uninstall App. مفيش بيانات تتمسح، لأن التطبيق مش بيحفظ حاجة.
