// Deploy as a Google Apps Script web app under the organization's account.
const departments = [
  'founder', 'info', 'partnerships', 'outreach', 'development',
  'administration', 'membership', 'volunteers', 'careers', 'donations', 'events'
];

function respond_(status) {
  return ContentService.createTextOutput(JSON.stringify({status}))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(event) {
  const post = event && event.postData;
  if (!post || post.type.split(';')[0] !== 'text/plain' || post.contents.length > 12000)
    return respond_('invalid');
  let data;
  try { data = JSON.parse(post.contents); }
  catch (_) { return respond_('invalid'); }
  if (!data || !departments.includes(data.department) || data.website !== '' ||
      typeof data.subject !== 'string' || !data.subject.trim() ||
      data.subject.length > 120 || /[\x00-\x1f\x7f]/.test(data.subject) ||
      typeof data.message !== 'string' || !data.message.trim() || data.message.length > 1500 ||
      typeof data.email !== 'string' || data.email.length > 254 ||
      !/^[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(data.email))
    return respond_('invalid');

  // Bound public traffic without storing visitor addresses or messages.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(2000)) return respond_('busy');
  try {
    const props = PropertiesService.getScriptProperties();
    const minute = Math.floor(Date.now()/60000);
    const day = Math.floor(minute/1440);
    const counts = JSON.parse(props.getProperty('inquiries') || '{}');
    const recent = counts.minute === minute ? counts.recent : 0;
    const total = counts.day === day ? counts.total : 0;
    if (recent >= 5 || total >= 80 || MailApp.getRemainingDailyQuota() < 1)
      return respond_('busy');
    props.setProperty('inquiries', JSON.stringify({minute,day,recent:recent+1,total:total+1}));
  } finally { lock.releaseLock(); }

  MailApp.sendEmail({
    to: data.department + '@msfempowerment.org',
    name: 'M.S.F.E. Website',
    subject: '[Website inquiry] ' + data.subject.trim(),
    body: 'Submitted through the public website. Contact email (unverified): ' +
      data.email + '\n\n' + data.message.trim()
  });
  return respond_('accepted');
}
