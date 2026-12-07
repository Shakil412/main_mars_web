(() => {
  'use strict';
  const API = 'https://plain-dew-dd94mars-express-api.shakilmiah412.workers.dev';
  // Keep the session token in memory only, never browser storage.
  let token = null;
  const loginNav = document.getElementById('login-nav');
  const joinNav = document.getElementById('join-nav');
  const profileNav = document.getElementById('profile-nav');
  const profileDialog = document.getElementById('customer-profile');
  const details = document.getElementById('profile-details');
  const loginDialog = document.getElementById('customer-login');
  const memberDialog = document.getElementById('membership');
  const today = new Date();
  memberDialog.querySelector('[name="birth_date"]').max = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
  function nav() {
    loginNav.hidden = !!token;
    joinNav.hidden = !!token;
    profileNav.hidden = !token;
  }
  function status(form, message, kind='') {
    const el = form.querySelector('[role="status"]');
    el.textContent = message;
    el.dataset.kind = kind;
  }
  function busy(form, value) {
    form.dataset.busy = value?'yes':'no';
    form.querySelectorAll('button').forEach(b => b.disabled = value);
  }
  async function call(path, method='GET', data) {
    let response;
    try {
      response = await fetch(API+path, {
        method, cache:'no-store', credentials:'omit',
        headers: {...(data?{'Content-Type':'application/json'}:{}), ...(token?{'Authorization':'Bearer '+token}:{})},
        ...(data?{body:JSON.stringify(data)}:{})
      });
    } catch { throw new Error('Could not connect to the account service. Please try again.'); }
    let result;
    try { result = await response.json(); } catch { throw new Error('Account service is not available yet.'); }
    if (!response.ok || !result.success) {
      const err = new Error(result.message || 'Something went wrong. Please try again.');
      err.status = response.status;
      throw err;
    }
    return result;
  }
  function renderProfile(customer) {
    details.replaceChildren();
    for (const [label,key] of [['Customer ID','customer_id'],['Name','name'],['Email','email'],['Phone','phone'],['Birth Date','birth_date'],['Status','status'],['Member Since','created_at']]) {
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;
      dd.textContent=customer[key] == null ? '—' : String(customer[key]);
      details.append(dt,dd);
    }
  }
  async function refreshProfile() {
    const form = profileDialog.querySelector('form');
    busy(form,true);
    status(form,'Loading profile…');
    details.replaceChildren();
    try {
      const result = await call('/api/me');
      renderProfile(result.customer);
      status(form,'');
    } catch (e) {
      if(e.status===401){
        token=null;nav();profileDialog.close();loginDialog.showModal();
        status(loginDialog.querySelector('form'),'Session expired. Please log in again.','error');
      } else status(form,e.message,'error');
    } finally {busy(form,false);}
  }
  document.querySelectorAll('[data-dialog]').forEach(button => {
    button.addEventListener('click', () => {
      button.closest('dialog')?.close();
      const target=document.getElementById(button.dataset.dialog);
      target.showModal();
      if(target===profileDialog)refreshProfile();
    });
  });
  document.querySelectorAll('.account-dialog').forEach(dialog => {
    const form=dialog.querySelector('form');
    form.querySelector('.account-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('cancel',event=>{if(form.dataset.busy==='yes')event.preventDefault();});
    dialog.addEventListener('close',()=>{
      if(!dialog.open){form.reset();status(form,'');}
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if(form.dataset.busy==='yes')return;
      if(dialog.id==='password-reset') return;
      const data=Object.fromEntries(new FormData(form));
      busy(form,true);
      status(form,'Please wait…');
      try {
        if(dialog===memberDialog){
          const result=await call('/api/register','POST',data);
          dialog.close();
          loginDialog.showModal();
          loginDialog.querySelector('[name="email"]').value=data.email;
          status(loginDialog.querySelector('form'),result.message,'success');
        } else if(dialog===loginDialog){
          const result=await call('/api/login','POST',data);
          if(typeof result.token!=='string'||!result.customer)throw new Error('Invalid login response.');
          token=result.token;nav();dialog.close();profileDialog.showModal();
          renderProfile(result.customer);
          status(profileDialog.querySelector('form'),'Logged in successfully.','success');
        } else if(dialog===profileDialog){
          await call('/api/logout','POST');
          token=null;nav();details.replaceChildren();dialog.close();
          loginDialog.showModal();
          status(loginDialog.querySelector('form'),'Logged out successfully.','success');
        }
      }catch(e){status(form,e.message,'error');}
      finally{busy(form,false);}
    });
  });
  nav();
})();
