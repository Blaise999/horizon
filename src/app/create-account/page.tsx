import CreatePage from '@/components/createpage';
export const metadata = { title: 'Create your Horizon profile – Horizon' };
export default function Page(){
  return <CreatePage allowTestRegistration={process.env.NODE_ENV === 'development'} previewOnly={process.env.VERCEL_ENV === 'preview'}/>;
}
