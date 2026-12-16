/** Shared request-only rail catalogue and input validation. No settlement integration. */
export const rails = [
 {id:'internal',label:'Between my accounts'}, {id:'ach',label:'ACH / US bank'}, {id:'wire',label:'Bank wire'}, {id:'international',label:'International / SWIFT'},
 {id:'zelle',label:'Zelle'}, {id:'paypal',label:'PayPal'}, {id:'venmo',label:'Venmo'}, {id:'cashapp',label:'Cash App'},
 {id:'revolut',label:'Revolut'}, {id:'wise',label:'Wise'}, {id:'alipay',label:'Alipay'}, {id:'wechat',label:'WeChat Pay'},
 {id:'billpay',label:'Bill payment'},
] as const;
export const networks = {BTC:'Bitcoin',ETH:'Ethereum',USDC:'Ethereum'} as const;
export type Asset = keyof typeof networks;
export type TransferDraft = {rail:string;amount:number;beneficiary:string;account:string;note:string;asset:string};
export function railLabel(rail:string){return rail==='crypto'?'Digital assets (legacy)':rails.find(r=>r.id===rail)?.label ?? rail;}
export function isAsset(value:unknown):value is Asset {return typeof value==='string' && Object.prototype.hasOwnProperty.call(networks,value);}
export function opposite(kind:string){return kind==="checking"?"savings":"checking";}
export function validateDraft(value:unknown):string|null {
 if(!value || typeof value!=='object')return 'Invalid request.';
 const d=value as Partial<TransferDraft>;
 if(!rails.some(r=>r.id===d.rail))return 'Choose a supported method.';
 if(d.account!=='checking'&&d.account!=='savings')return 'Choose a source account.';
 if(typeof d.amount!=='number'||!Number.isFinite(d.amount)||d.amount<=0||d.amount>1000000||Number(d.amount.toFixed(2))!==d.amount)return 'Enter a USD amount between 0.01 and 1,000,000 with up to two decimal places.';
 if(typeof d.beneficiary!=='string'||d.beneficiary.trim().length<2||d.beneficiary.length>160)return 'Enter a recipient or destination label (2–160 characters).';
 if(d.rail==='internal'&&d.beneficiary!=='My '+opposite(d.account))return 'Select the other ledger as destination.';
 if(typeof d.note!=='string'||d.note.length>500)return 'Keep the note under 500 characters.';
 if(d.rail==='crypto'&&!isAsset(d.asset))return 'Choose a supported digital asset.';
 return null;
}
