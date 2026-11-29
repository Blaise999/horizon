import CreatePage from '@/components/createpage';
export const metadata = { title: 'Create your test profile – Horizon' };
export default function Page(){
  return <CreatePage allowTestRegistration={process.env.NODE_ENV === 'development'}/>;
}
