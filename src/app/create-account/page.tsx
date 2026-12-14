import CreatePage from '@/components/createpage';
export const metadata = { title: 'Create your Horizon profile – Horizon' };
export default function Page(){
  return <CreatePage allowTestRegistration={process.env.NODE_ENV === 'development' || process.env.HORIZON_PREVIEW_SIGNUP === 'true'}/>;
}
