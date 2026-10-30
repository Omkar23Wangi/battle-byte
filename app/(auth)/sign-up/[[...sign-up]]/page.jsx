import { SignUp } from '@clerk/nextjs';
import Link from 'next/link';

export default function SignUpPage() {
    return (
        <div className="h-screen grid grid-cols-1 lg:grid-cols-12 bg-[url('/sign.jpg')] bg-cover bg-center text-white">
           
           
            <div className="lg:col-span-5 flex flex-col justify-center items-center p-6 relative">
                <div className="absolute inset-0  pointer-events-none" />
              
                <div className="relative z-10 w-full max-w-md flex flex-col items-center">
                  

                    <SignUp />
                </div>
            </div>
        </div>
    );
}
