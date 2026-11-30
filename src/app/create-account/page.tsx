import CreatePage from '@/components/createpage';
export const metadata = { title: 'Create your Horizon profile – Horizon' };
export default function Page(){
  return <CreatePage registrationOpen={process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'production'}/>;
}
