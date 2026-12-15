# إيوان | Iwan

ثيم هادي للعين لواجهة ERPNext Desk v16، عربي من الأول.

A calm, Arabic-first Desk theme for ERPNext v16.

## الحالة دلوقتي / Status

**النسخة 0.0.1: أول خطوة آمنة على موقع حقيقي.** بتغيّر لون التمييز في الوضع الفاتح بس (لازوردي بدل الأسود)، عن طريق متغيرات CSS اللي Desk بيستخدمها أصلًا. مفيش DocTypes، ولا أحداث على المستندات، ولا مهام مجدولة، فمش بتقرا ولا بتكتب أي بيانات.

التصميم الكامل (الـDock بأسماء، وقايمة «انتقل إلى»، والإعدادات، والحالات) لسه نموذج في [`design/`](design/README.md). هيدخل التطبيق خطوة خطوة بعد ما نفحص شكل صفحات Desk على موقع اختبار v16.

Version 0.0.1 only recolours the light-mode accent through Desk's own CSS variables. The full design is a static mock in [`design/`](design/README.md).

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
