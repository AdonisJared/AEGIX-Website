'use strict';
const menu=document.querySelector('#menu'),links=document.querySelector('#links'),lang=document.querySelector('#language');
menu.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
links.addEventListener('click',e=>{if(e.target.closest('a')){links.classList.remove('open');menu.setAttribute('aria-expanded','false')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){links.classList.remove('open');menu.setAttribute('aria-expanded','false')}});
function setLanguage(value){const en=value==='en';document.documentElement.lang=en?'en':'es';document.querySelectorAll('[data-es][data-en]').forEach(el=>{el.textContent=en?el.dataset.en:el.dataset.es});lang.textContent=en?'ES':'EN';lang.setAttribute('aria-label',en?'Cambiar a español':'Switch to English');document.title=en?'AEGIX — Absolute protection':'AEGIX — Protección absoluta';try{localStorage.setItem('aegix-language',value)}catch{}}
lang.addEventListener('click',()=>setLanguage(document.documentElement.lang==='es'?'en':'es'));try{if(localStorage.getItem('aegix-language')==='en')setLanguage('en')}catch{}
const art=document.querySelector('.mascot');function showArt(){if(art.naturalWidth>0){art.hidden=false;document.querySelector('.guardian').hidden=true}}art.addEventListener('load',showArt);if(art.complete)showArt();

// Switch to the full-bleed artwork only when the real high-resolution file is present.
const celestial=new Image();celestial.onload=()=>document.querySelector('.hero-stage').classList.add('has-celestial');celestial.src='./assets/celestial-hero.webp';
