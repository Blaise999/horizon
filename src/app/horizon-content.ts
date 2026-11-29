export const login = "/dashboard/loginpage";
export const enrollment = "/create-account";
export const photo = (id:number,width:number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

export const stories = [
  {publisher:"Walmart", date:"2026-11-19", displayDate:"Nov 19, 2026", title:"Walmart lifts its full-year outlook as online sales grow 17%", summary:"Quarterly revenue reached $188.8 billion, with U.S. online sales up 23% from a year earlier.", image:5498236, alt:"Shoppers with carts in a grocery aisle", url:"https://stock.walmart.com/sec-filings/all-sec-filings/content/0000104169-26-000168/earningsreleasefy27q3.htm"},
  {publisher:"Mastercard", date:"2026-10-29", displayDate:"Oct 29, 2026", title:"Mastercard’s quarterly revenue rises 14% to $9.8 billion", summary:"The payments company recorded $4.6 billion in net income for the third quarter.", image:7621131, alt:"Hands holding a payment card at a checkout terminal", url:"https://investor.mastercard.com/files/content_files/3Q26-Mastercard-Earnings-Release.pdf"},
  {publisher:"Visa", date:"2026-10-27", displayDate:"Oct 27, 2026", title:"Visa publishes its fourth-quarter and full-year results", summary:"Visa released its fiscal 2026 earnings materials and held a webcast to discuss the year’s performance.", image:259200, alt:"Close-up of payment cards beside a wallet", url:"https://investor.visa.com/news/news-details/2026/Visa-Fiscal-Fourth-Quarter-and-Full-Year-2026-Financial-Results/default.aspx"}
];

type Item = [id:string, title:string, body:string, action:string, href:string];
type Chapter = {id:string;name:string;title:string;body:string;image:number;alt:string;items:Item[]};
const dash="/dashboard";
export const chapters:Chapter[]=[
 {id:"personal",name:"Personal",title:"Your everyday accounts",body:"Start with the account you use most. Balances, entries and requests are available after sign-in.",image:36276097,alt:"Front steps of a New York brownstone",items:[
 ["checking","Checking","Find your checking balance and the entries behind it.","View checking",login],
 ["savings","Savings","Keep the money you set aside in view.","View savings",login],
 ["overview","Account overview","See your accounts and recent activity together.","Open overview",login],
 ["activity","Activity finder","Search your history by description and narrow it by account.","Search activity",login],
 ["profile","Contact details","Review the name and phone number on your profile.","Edit details",login]]},
 {id:"payments",name:"Payments",title:"Follow the money",body:"Choose the right request and follow its progress from your dashboard.",image:7621131,alt:"A customer presents a payment card at a terminal",items:[
 ["domestic","Domestic requests","Choose ACH for a U.S. bank transfer request.","Choose ACH",login],
 ["wire","Wire requests","Select wire and enter the recipient and amount for review.","Choose wire",login],
 ["international","International requests","Start a request for an overseas recipient.","Choose international",login],
 ["assets","Digital asset requests","Select an asset and network when preparing your request.","Choose digital assets",login],
 ["tracking","Request tracker","Find a reference and see whether its review is pending, approved or declined.","Track a request",login]]},
 {id:"planning",name:"Planning tools",title:"Run the numbers",body:"Use your own figures. Each result updates as you type, and your entries stay in this browser session.",image:6962993,alt:"A woman works through figures with a notebook and calculator",items:[
 ["goal","Savings timeline","How many months until you reach your target?","",""],
 ["monthly","Monthly contribution","How much would you need to set aside each month?","",""],
 ["cashflow","Monthly cash flow","See what remains after your monthly expenses.","",""],
 ["reserve","Reserve coverage","How long could your reserve cover your expenses?","",""],
 ["split","Split an expense","Divide a shared cost evenly across a group.","",""]]},
 {id:"companies",name:"Market desk",title:"Inside the companies",body:"Follow the companies behind the headlines, from the checkout counter to the trading floor.",image:34164498,alt:"Two café owners behind their shop counter",items:[
 ["retail","Retail earnings","Walmart’s filings cover store sales, digital orders and operating margins.","Walmart investor relations","https://stock.walmart.com/"],
 ["networks","Payment networks","Explore Mastercard’s quarterly results and investor presentations.","Mastercard investor relations","https://investor.mastercard.com/"],
 ["visa","Visa earnings","Find Visa’s financial statements and earnings webcasts by quarter.","Visa quarterly earnings","https://investor.visa.com/financial-information/quarterly-earnings/"],
 ["filings","Company filings","Look up a U.S. public company by name or ticker.","Search SEC filings","https://www.sec.gov/edgar/search/"],
 ["rates","Treasury yields","Look up the Treasury’s published daily rates by maturity.","View Treasury rates","https://home.treasury.gov/resource-center/data-chart-center/interest-rates"]]},
 {id:"security",name:"Security",title:"Control your access",body:"Review your sign-in details and manage the sessions connected to your profile.",image:5108585,alt:"Street signs in New York’s financial district",items:[
 ["center","Security center","See verification status and authentication details for your signed-in account.","Review security",login],
 ["sessions","Session controls","Revoke refresh access for other sessions from the security center.","Manage sessions",login],
 ["recovery","Password recovery","Start a password reset using your registered email address.","Recover access",dash+"/forgotpassword"],
 ["notices","Account notices","Read new messages and revisit previous account updates.","Read messages",login],
 ["help","Contact support","Find assistance with account access or a request you recognize.","Open support",login]]},
 {id:"membership",name:"Registration",title:"Get started with Horizon",body:"Choose an account, submit your details and follow your application through review.",image:8250947,alt:"An open notebook, pen and calculator on a desk",items:[
 ["choose","Choose an account","Select checking or savings in the first step of registration.","Start an application",enrollment],
 ["details","Personal details","Use your legal name and an email address you can access.","Enter details",enrollment],
 ["passphrase","Sign-in setup","Create your password and confirm it before submitting.","Set up access",enrollment],
 ["review","Application status","Sign in to see the current decision on your submitted application.","Check status",login],
 ["return","Returning clients","Go directly to the sign-in page with your registered email.","Client sign in",login]]}
];

export const photos:Record<string,[number,string]> = {
 "checking": [
  7679883,
  "A Woman Swiping the Card on the Payment Terminal in Front of the Cashier"
 ],
 "savings": [
  9755383,
  "Close-Up Shot of a Person Holding a Jar with Coins"
 ],
 "overview": [
  8062355,
  "Financial analysis with laptop and documents on desk"
 ],
 "activity": [
  6801649,
  "Laptop and Financial Documents on Desk"
 ],
 "profile": [
  16618114,
  "A Group of Friends on a Sidewalk in City"
 ],
 "domestic": [
  12935071,
  "A Close-Up Shot of a Person Having a Card Payment"
 ],
 "wire": [
  35328383,
  "Historic Skyscrapers in Downtown New York City"
 ],
 "international": [
  12564072,
  "Financial District in New York"
 ],
 "assets": [
  4449793,
  "Unrecognizable person providing plastic card for payment"
 ],
 "tracking": [
  6694492,
  "An Accountant's Workspace"
 ],
 "goal": [
  9821387,
  "Clear Glass Jar With Silver Coins"
 ],
 "monthly": [
  12644987,
  "Hand Putting Coins into Jar"
 ],
 "cashflow": [
  4386373,
  "Calculator and Notepad placed over Stack of Paper Bills"
 ],
 "reserve": [
  6964105,
  "Couple Looking at their Bills"
 ],
 "split": [
  36764839,
  "Smiling Friends Taking a Selfie in a Cafe"
 ],
 "retail": [
  40977565,
  "Shopkeeper in a Local Nigerian Convenience Store"
 ],
 "networks": [
  8475156,
  "A Person Paying with a Bank Card"
 ],
 "visa": [
  8834114,
  "Person Paying Using Card"
 ],
 "filings": [
  34032673,
  "Iconic Skyscrapers in New York Financial District"
 ],
 "rates": [
  7078873,
  "Modern skyscrapers in financial district"
 ],
 "center": [
  7641991,
  "Keys inserted in the Lock of a Door"
 ],
 "sessions": [
  13963754,
  "Close-Up Photograph of a Keyhole"
 ],
 "recovery": [
  333837,
  "Close Up of Keys"
 ],
 "notices": [
  6964332,
  "Person Holding Black Laptop Computer"
 ],
 "help": [
  6205453,
  "Couple of colleagues having conversation in street near cafe"
 ],
 "choose": [
  34066105,
  "Close-Up of a Hand Writing a Formal Document"
 ],
 "details": [
  8730374,
  "A Person Writing on the Document"
 ],
 "passphrase": [
  7054505,
  "A Person Signing a Document"
 ],
 "review": [
  7841506,
  "Close-Up Shot of a Person Writing on a Contract"
 ],
 "return": [
  8441815,
  "Close-Up Shot of a Person Signing on a Paper"
 ],
 "news": [
  6016794,
  "Low-Angle Shot of High-Rise Buildings in the City"
 ],
 "finder": [
  6140641,
  "Cheerful multiethnic friends on street"
 ]
};
export const destinations = [...chapters.flatMap(c=>[c.id,...c.items.map(i=>i[0])]),"news","finder"];
export const pathFor=(slug:string)=>"/explore/"+slug;
