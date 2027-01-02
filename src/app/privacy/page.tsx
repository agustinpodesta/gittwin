import type { Metadata } from "next";
import Link from "next/link";
import JoinCard from "@/components/JoinCard";
import { Logo } from "@/components/TopBar";

export const metadata: Metadata = { title: "Your data on GitTwin", description: "What GitTwin saves, who sees it, and how to remove yourself." };

const H = "mt-10 text-[24px] font-extrabold leading-tight tracking-[-0.035em]";
const UL = "mt-3 list-disc space-y-1.5 pl-5 marker:text-pink";

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-[620px] px-5 pb-20 pt-8 text-[16px] leading-relaxed">
      <Link href="/" className="inline-flex items-center gap-2 font-extrabold tracking-[-0.04em]"><Logo size={26} /> gittwin</Link>
      <h1 className="mt-10 text-[clamp(40px,10vw,60px)] font-extrabold leading-[0.92] tracking-[-0.05em]" style={{ fontStretch: "78%" }}>Your data, in plain words</h1>
      <p className="mt-5 text-[18px]">GitTwin uses public GitHub information to match developers with each other. We don&apos;t sell it, show ads or use it for anything else.</p>

      <h2 className={H}>If you only search</h2>
      <p className="mt-3">We read the public profile of the username you type and keep it for about a day so the page works. It is never shown to anyone as a match, and then it&apos;s deleted. The live feed only says that &ldquo;someone&rdquo; found a match, unless you copy your link or invite a friend. Then your username appears there too. Sharing a picture of a slide doesn&apos;t post anything.</p>

      <h2 className={H}>If you join</h2>
      <p className="mt-3">You can be shown as someone&apos;s twin. We save:</p>
      <ul className={UL}>
        <li>your public GitHub profile: name, username, photo, bio, location, company, follower and project counts</li>
        <li>what we work out from your public projects: your interests, short quotes from your descriptions and READMEs, languages, and the time of day you usually commit</li>
        <li>the email address GitHub sends us when you sign in. It is only used for signing in. We never show it or email you.</li>
      </ul>
      <p className="mt-3">Anyone who matches with you, or types your username, can see your public profile and those quotes. Signing in doesn&apos;t give us access to your code or private projects, and we can&apos;t change anything on your GitHub.</p>

      <h2 className={H}>If you never joined, but you&apos;re here</h2>
      <p className="mt-3">We started with a set of open source developers, using only their public GitHub information, so that early visitors would have someone to match with. In January 2027 we added 46 more, chosen by hand. If you&apos;re one of them and would rather not be, remove yourself below.</p>

      <h2 className={H}>Remove yourself</h2>
      <p className="mt-3">Sign in with GitHub so we know it&apos;s really you. We then delete your profile, your matches and your sign-in, and keep only your username on a &ldquo;don&apos;t include&rdquo; list so you aren&apos;t added again. Cards other people already saved to their own devices are out of our reach.</p>
      <div id="join" className="mt-5 scroll-mt-6"><JoinCard place="privacy" /></div>

      <h2 className={H}>Where it lives</h2>
      <p className="mt-3">In a Supabase database in Seoul. The site runs on Vercel. Both keep standard technical logs, such as IP addresses. Signing in saves a login token in your browser; there are no tracking cookies.</p>

      <h2 className={H}>Questions</h2>
      <p className="mt-3">Open an issue on <a className="font-bold underline decoration-pink decoration-2 underline-offset-4" href="https://github.com/agustinpodesta/gittwin/issues" target="_blank" rel="noopener">GitHub</a>. Please don&apos;t post anything private there, since it&apos;s public.</p>
      <p className="mt-10 font-mono text-xs text-muted">Last updated 2 January 2027</p>
    </main>
  );
}
