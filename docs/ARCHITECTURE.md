# معماری سیستم — زبان برای فرار از ایران

## ۱. نمای کلی
«زبان برای فرار از ایران» یک پلتفرم یادگیری زبان انگلیسی به‌صورت **Offline-First PWA** با پالت طبیعی سبز جنگلی و کاغذی (تم روشن و تاریک) است.

## ۲. لایه‌های سیستم
1. **Content Layer (GitHub Actions + Static JSON):** محتوای آموزشی از Google Docs استخراج، اعتبارسنجی (Zod) و با شناسه‌های پایدار (`u10_v_manage`) در `public/content/` منتشر می‌شود.
2. **Client Core (React + TypeScript + Dexie IndexedDB):** تعاملات، مرورهای FSRS و تاریخچه جلسات به‌صورت محلی ذخیره می‌شوند تا اپ بدون اینترنت و بدون Login اجباری کار کند.
3. **Auth & Cloud Sync (Supabase Free + RLS):** صفحه تمام‌صفحه ورود/ثبت‌نام برای ذخیره دائمی امتیازها، Streak، وضعیت لغات و همگام‌سازی بین دستگاه‌ها.
4. **Groq Educational Analyzer (Server-Side Only):** ماژول تحلیل متن آموزشی با ۵ پرامپت آماده که صرفاً برای کاربران واردشده و از طریق Supabase Edge Function (`supabase/functions/groq-analyze`) اجرا می‌شود (بدون نیاز به ورود کلید API در دستگاه کاربر).
