const initializedForms = new WeakSet();
const text = (value) => String(value ?? '').trim();

export function validateEnquiry(values = {}) {
  // A trapped submission must produce neither errors nor a success state.
  if (text(values.website)) return {};
  const errors = {};
  const name = text(values.name);
  const email = text(values.email);
  const phone = text(values.phone).replace(/[\s-]/gu, '');
  const code = text(values.country_code);

  if (!name) errors.name = 'Enter the parent or guardian name.';
  else if ([...name].length < 2 || [...name].length > 80) {
    errors.name = 'Enter a name between 2 and 80 characters.';
  } else if (!/^(?=.*\p{L})[\p{L}\p{M} '\u2019.\-]+$/u.test(name)) {
    errors.name = 'Use only letters, spaces, apostrophes, hyphens and full stops in the name.';
  }

  if (!email) errors.email = 'Enter your email address.';
  else if (email.length > 120) errors.email = 'Use an email address of 120 characters or fewer.';
  else if (!/^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email)) {
    errors.email = 'Enter an email address in the format name@example.com.';
  }

  if (!phone) errors.phone = 'Enter your mobile number.';
  else if (code === '+974' && !/^[3-7]\d{7}$/.test(phone)) {
    errors.phone = 'Enter an 8-digit Qatar number starting with 3, 4, 5, 6 or 7.';
  } else if (code === 'other' && !/^\+?\d{7,15}$/.test(phone)) {
    errors.phone = 'Enter 7 to 15 digits, with an optional + at the start; spaces and hyphens are allowed.';
  } else if (code !== '+974' && code !== 'other' && !/^\d{6,14}$/.test(phone)) {
    errors.phone = 'Enter 6 to 14 digits without the country code; spaces and hyphens are allowed.';
  }
  if (!text(values.grade)) errors.grade = 'Select the desired grade.';
  if (!text(values.academic_year)) errors.academic_year = 'Select an academic year.';
  return errors;
}

export function initEnquiryForm(form) {
  if (!form || initializedForms.has(form)) return;
  const status = form.querySelector('.enquiry__status');
  if (!status) return;
  const doc = form.ownerDocument;
  const fields = ['name', 'email', 'phone', 'grade', 'academic_year'];
  let attempted = false;
  const readValues = () => Object.fromEntries(
    [...new doc.defaultView.FormData(form)].map(([key, value]) => [key, text(value)]),
  );
  const showError = (key, message = '') => {
    const field = form.elements.namedItem(key);
    if (!field) return;
    const wrapper = field.closest('.field');
    const error = wrapper?.querySelector('.field__error');
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    wrapper?.classList.toggle('is-invalid', Boolean(message));
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = readValues();
    if (values.website) return;
    attempted = true;
    status.hidden = true;
    form.classList.remove('is-submitted');
    const errors = validateEnquiry(values);
    fields.forEach((key) => showError(key, errors[key]));
    const firstInvalid = fields.find((key) => errors[key]);
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid).focus();
      return;
    }
    const heading = doc.createElement('h4');
    heading.textContent = 'Thank you. This is a demonstration form.';
    const detail = doc.createElement('p');
    detail.textContent = 'Your enquiry has not been sent: the admissions team will receive enquiries once the website is connected. Next step: the team will contact you by your preferred method.';
    status.replaceChildren(heading, detail);
    form.reset();
    attempted = false;
    form.classList.add('is-submitted');
    status.hidden = false;
    status.focus();
  });
  const revalidate = (event) => {
    if (!attempted) return;
    const key = event.target.name === 'country_code' ? 'phone' : event.target.name;
    if (!fields.includes(key)) return;
    const values = readValues();
    if (values.website) return;
    showError(key, validateEnquiry(values)[key]);
  };
  form.addEventListener('input', revalidate);
  form.addEventListener('change', revalidate);
  doc.addEventListener('click', (event) => {
    const wanted = event.target.closest?.('[data-contact-pref]')?.dataset.contactPref;
    if (!wanted) return;
    form.querySelectorAll('input[name="contact_pref"]').forEach((input) => {
      if (input.value === wanted) input.checked = true;
    });
  });
  form.noValidate = true;
  initializedForms.add(form);
}
