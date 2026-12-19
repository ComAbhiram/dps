import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Load the browser ES module without changing the project's package type.
const source = await readFile(new URL('../js/components/enquiry-form.js', import.meta.url), 'utf8');
const { validateEnquiry, initEnquiryForm } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
);
const valid = {
  name: 'Sara Ali', email: 'sara@example.com', country_code: '+974',
  phone: '55123456', grade: 'Primary Years', academic_year: '2026–27',
  contact_pref: '', website: '',
};
let cases = 0;
function accepts(patch = {}) {
  assert.deepEqual(validateEnquiry({ ...valid, ...patch }), {}, JSON.stringify(patch));
  cases += 1;
}
function rejects(field, patch) {
  const errors = validateEnquiry({ ...valid, ...patch });
  assert.equal(typeof errors[field], 'string', JSON.stringify(patch));
  assert.ok(errors[field].length > 10);
  cases += 1;
}

accepts();
accepts(Object.fromEntries(Object.entries(valid).map(([key, value]) => [key, `  ${value}  `])));
for (const name of ['Li', 'A'.repeat(80), 'مُحَمَّد علي', '李明', 'अनिता शर्मा',
  "Anne-Marie O'Neil", 'D’Arcy St. John', 'Jose\u0301']) accepts({ name });
for (const name of ['', '   ', 'A', 'A'.repeat(81), 'Sara2', 'Sara_Ali',
  'Sara@Ali', 'Sara🙂', 'Sara\nAli', '--']) rejects('name', { name });

for (const email of ['a+b@example.co.uk', 'a@sub-domain.example',
  `${'a'.repeat(108)}@example.com`]) accepts({ email });
for (const email of ['', ' ', 'a@b', '@example.com', 'a@.com', 'a@@example.com',
  'a b@example.com', 'a..b@example.com', 'a@example..com', 'a@-example.com',
  `${'a'.repeat(109)}@example.com`]) rejects('email', { email });

for (const start of ['3', '4', '5', '6', '7']) accepts({ phone: `${start}1234567` });
accepts({ phone: '55 12-34 56' });
for (const phone of ['', ' ', '---', '25123456', '85123456', '95123456',
  '05123456', '15123456', '5512345', '551234567', '+55123456', '55abcdef',
  '55(123456)', '5512.3456', '٥٥١٢٣٤٥٦']) rejects('phone', { phone });

for (const country_code of ['+91', '+971', '+966', '+965', '+968', '+973', '+44']) {
  for (const phone of ['123456', '12345678901234', '123-456 789']) accepts({ country_code, phone });
  for (const phone of ['12345', '123456789012345', '+1234567', '123abc']) {
    rejects('phone', { country_code, phone });
  }
}
for (const phone of ['1234567', '+1234567', '123456789012345', '+123456789012345',
  '+123 456-789']) accepts({ country_code: 'other', phone });
for (const phone of ['123456', '+123456', '1234567890123456', '+1234567890123456',
  '++1234567', '123+4567', '1234abc']) rejects('phone', { country_code: 'other', phone });

for (const field of ['grade', 'academic_year']) {
  for (const value of ['', ' ', undefined]) rejects(field, { [field]: value });
}
for (const contact_pref of [undefined, '', 'phone', 'email', 'whatsapp', 'visit']) accepts({ contact_pref });
accepts({ website: 'bot.example', name: '', email: '', phone: '', grade: '', academic_year: '' });
rejects('name', { website: '   ', name: '' });
assert.deepEqual(Object.keys(validateEnquiry()).sort(), ['academic_year', 'email', 'grade', 'name', 'phone']);
const original = { ...valid, name: ' Sara Ali ', phone: '55-123-456' };
const snapshot = { ...original };
validateEnquiry(original);
assert.deepEqual(original, snapshot, 'Validation must not mutate its input');
assert.doesNotThrow(() => initEnquiryForm(null));
const lightboxSource = await readFile(new URL('../js/components/lightbox.js', import.meta.url), 'utf8');
const { initLightbox } = await import(`data:text/javascript;base64,${Buffer.from(lightboxSource).toString('base64')}`);
assert.doesNotThrow(() => initLightbox(null, null));
assert.doesNotThrow(() => initLightbox({}, null));
assert.doesNotThrow(() => initLightbox(null, {}));
console.log(`Passed ${cases} validation cases, purity check and null initialization checks.`);
