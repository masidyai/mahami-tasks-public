/* اختبارات سريعة للتطبيق باستخدام jsdom */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

const dom = new JSDOM(html, {
  url: 'https://mahami-tasks.apps.masidy.dev/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});

const { window } = dom;
const { document } = window;

/* نشغّل كود التطبيق يدويًا (jsdom مش هيحمّل السكريبت الخارجي لوحده) */
window.eval(appJs);

function assert(cond, msg) {
  if (!cond) {
    console.error('✗ ' + msg);
    process.exit(1);
  }
  console.log('✓ ' + msg);
}

const input = document.getElementById('task-input');
const form = document.getElementById('task-form');
const list = document.getElementById('task-list');

/* 1) إضافة مهمة */
input.value = 'أول مهمة تجربة';
form.dispatchEvent(new window.Event('submit', { cancelable: true }));
assert(list.querySelectorAll('li.task').length === 1, 'المهمة اتضافت في اللستة');
assert(list.textContent.includes('أول مهمة تجربة'), 'نص المهمة ظاهر صح');

/* 2) اتسجلت في localStorage */
const saved = JSON.parse(window.localStorage.getItem('mahami.tasks.v1'));
assert(Array.isArray(saved) && saved.length === 1, 'المهمة اتسجلت في localStorage');

/* 3) شطب المهمة */
list.querySelector('.check').click();
assert(list.querySelector('li.task.done') !== null, 'المهمة بقت مكتملة');
assert(JSON.parse(window.localStorage.getItem('mahami.tasks.v1'))[0].done === true, 'الشطب اتسجل');

/* 4) الفلاتر */
document.querySelector('[data-filter="active"]').click();
assert(list.querySelectorAll('li.task').length === 0, 'فلتر المستحقة مظبوط');
document.querySelector('[data-filter="done"]').click();
assert(list.querySelectorAll('li.task').length === 1, 'فلتر المكتملة مظبوط');
document.querySelector('[data-filter="all"]').click();

/* 5) المسح */
list.querySelector('.delete').click();
assert(list.querySelectorAll('li.task').length === 0, 'المهمة اتمسحت');
assert(JSON.parse(window.localStorage.getItem('mahami.tasks.v1')).length === 0, 'المسح اتسجل');

/* 6) مدخل فاضي بيتعمله تجاهل */
input.value = '   ';
form.dispatchEvent(new window.Event('submit', { cancelable: true }));
assert(list.querySelectorAll('li.task').length === 0, 'المدخل الفاضي بيتجاهل');

/* 7) الإحصائيات والبروجرس */
input.value = 'مهمة للإحصائيات';
form.dispatchEvent(new window.Event('submit', { cancelable: true }));
assert(document.getElementById('stats-total').textContent === '1', 'عدّاد الكل شغال');
assert(document.getElementById('stats-done').textContent === '0', 'عدّاد المكتمل شغال');
assert(document.getElementById('progress-text').textContent === '0%', 'شريط التقدم شغال');

/* 8) التعديل */
const textSpan = list.querySelector('.task-text');
textSpan.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
const editInput = list.querySelector('.edit-input');
assert(editInput !== null, 'وضع التعديل اتفتح');
editInput.value = 'مهمة متعدّلة';
editInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
assert(list.textContent.includes('مهمة متعدّلة'), 'النص اتعدّل');
assert(JSON.parse(window.localStorage.getItem('mahami.tasks.v1'))[0].text === 'مهمة متعدّلة', 'التعديل اتسجل');

/* 9) امسح المكتملة */
list.querySelector('.check').click();
document.getElementById('clear-done').click();
assert(list.querySelectorAll('li.task').length === 0, 'زرار امسح المكتملة شغال');

console.log('\nكل الاختبارات عدّت بنجاح ✅');
