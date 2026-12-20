/* A narrow, read-only subset of bitcoin: URIs. Never pass the input to a URL handler. */
(() => {
 'use strict';
 const example = 'bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq9e75rs';
 function stop(message,field = 'link87') {
   const error = new Error(message);
   error.field = field;
   throw error;
 }
 function parseBTC(text,field) {
   if (text.length > 17 || !/^[0-9]{1,8}(?:\.[0-9]{1,8})?$/.test(text) || /\s/.test(text))
     stop('Use a positive BTC amount with a decimal point if needed, up to eight decimal places. Remove spaces and separators.',field);
   const [whole,fraction='']=text.split('.');
   const sats=BigInt(whole)*100000000n+BigInt(fraction.padEnd(8,'0'));
   if (sats === 0n || sats > 2100000000000000n) stop('This amount is outside the supported range of 1 sat to 21 million BTC.',field);
   return sats;
 }
 function parseQuery(text) {
   const seen = new Set();
   let amount=null;
   for (const pair of text.split('&')) {
     const parts=pair.split('=');
     const key=parts[0], lower=key.toLowerCase();
     if (lower.startsWith('req-')) stop('This link requires a feature outside this checker. Do not remove the required field. Confirm the instructions directly with the recipient.');
     if (!['amount','label','message'].includes(lower)) stop('Unsupported link. This checker only reads a single on-chain address, amount, label and message. Confirm the payment method separately.');
     if (seen.has(lower)) stop('This link repeats a field. Ask for a new link with a single value for each field.');
     if (key !== lower) stop('This checker supports lowercase field names only. Ask for a standard on-chain link.');
     seen.add(key);
     if (parts.length !== 2) stop('A field is incomplete or contains an extra equals sign. Request a fresh link.');
     const raw=parts[1];
     if (key==='amount') amount=parseBTC(raw,'link87');
     else {
       if (/[^A-Za-z0-9_.!~*'():@+$,;/?%\-]/.test(raw)) stop('The link contains text that needs URL encoding. Ask for a fresh link.');
       let decoded;
       try {decoded=decodeURIComponent(raw)} catch {stop('The link contains unreadable encoded text. Ask for a fresh link.')}
       if (/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/.test(decoded)) stop('The link contains hidden control characters. Ask for a fresh link.');
     }
   }
   return {amount,labels:seen.has('label')||seen.has('message')};
 }
 const normalize=text=>/^bc1/i.test(text)?text.toLowerCase():text;
 async function checkAddress(address,field) {
   const outcome=await window.QAIAddress87.check(address);
   if(outcome.ok) return outcome.type;
   const source=field==='link87'?'The address in the link':'The expected address';
   if(outcome.reason==='network') stop(source+' is for another network. Only Bitcoin mainnet is supported.',field);
   if(outcome.reason==='unavailable') stop('Address checking is unavailable. Reopen this page over HTTPS in a current browser.',field);
   if(outcome.reason==='unsupported') stop(source+' uses a format this tool cannot check.',field);
   stop(source+' failed its format or checksum check. Confirm the full address through a separate channel.',field);
 }
 async function inspect(link,expectedAddress='',expectedBTC='') {
   if(!/^bitcoin:/i.test(link)) stop('Paste a public link starting with bitcoin: and a Bitcoin address.');
   if(link.length>2048 || /[^\x21-\x7e]|#/.test(link)) stop('Use one complete link without spaces, fragments or line breaks, up to 2,048 characters.');
   const end=link.indexOf('?');
   const address=link.slice(8,end===-1?undefined:end);
   if(!address || address[0]==='/') stop('A single Bitcoin mainnet address must follow bitcoin: directly. Other payment methods are outside this check.');
   const {amount,labels}=end===-1?{amount:null,labels:false}:parseQuery(link.slice(end+1));
   const expected=expectedBTC===''?null:parseBTC(expectedBTC,'value87');
   const type=await checkAddress(address,'link87');
   if(expectedAddress!=='') await checkAddress(expectedAddress,'address87');
   const canonical=normalize(address);
   const matchAddress=expectedAddress===''?null:canonical===normalize(expectedAddress);
   const delta=amount===null||expected===null?null:amount-expected;
   return {address,type,amount,expected,delta,matchAddress,labels,demo:canonical===example||normalize(expectedAddress)===example};
 }
 window.QAIPayment87=Object.freeze({inspect,example});
})();
