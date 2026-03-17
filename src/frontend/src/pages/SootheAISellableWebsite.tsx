import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeDollarSign,
  Brain,
  Building2,
  CheckCircle2,
  Globe,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const stats = [
  { value: "24/7", label: "Always-available support experience" },
  { value: "B2C + B2B", label: "Subscription and enterprise-ready model" },
  { value: "Global", label: "Built for multilingual and scalable expansion" },
];

const features = [
  {
    icon: MessageCircleHeart,
    title: "Calm-first AI conversations",
    desc: "A supportive chat experience designed around emotional comfort, reflection, and gentle engagement.",
  },
  {
    icon: ShieldCheck,
    title: "Trust-focused product design",
    desc: "Clear privacy positioning, responsible AI framing, and safe product messaging for a sensitive category.",
  },
  {
    icon: Building2,
    title: "Ready for enterprise wellness",
    desc: "Positioned for employee wellbeing programs, HR partnerships, and white-label opportunities.",
  },
  {
    icon: Globe,
    title: "Scalable digital asset",
    desc: "Built to evolve into web app, mobile app, API product, or acquisition-ready startup brand.",
  },
];

const businessModels = [
  "Premium monthly subscription for individual users",
  "Corporate wellness plans for teams and employee programs",
  "White-label partnerships for healthcare and wellness platforms",
  "API or embedded AI support layer for third-party apps",
];

const buyers = [
  "Health-tech founders",
  "SaaS product studios",
  "Mental wellness startups",
  "Corporate wellbeing providers",
  "AI product aggregators",
  "Acquisition-focused operators",
];

const demoMessages = [
  { role: "user", text: "I feel really stressed today." },
  {
    role: "bot",
    text: "I'm here with you 💙 Want to talk about what's making today feel heavy?",
  },
  { role: "user", text: "It's mostly work pressure and overthinking." },
  {
    role: "bot",
    text: "That sounds exhausting. Let's slow it down together. What feels most urgent right now?",
  },
];

const roadmap = [
  "Launch public MVP with login, saved chats, and onboarding",
  "Add mood tracking, journaling prompts, and guided routines",
  "Expand into mobile app and multilingual support",
  "Build B2B dashboard for employee wellness deployments",
];

export default function SootheAISellableWebsite() {
  return (
    <div className="min-h-screen bg-[#06111f] text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_80%_20%,rgba(59,130,246,0.18),transparent_24%),linear-gradient(to_bottom,#07111f,#071827,#081d2c)]" />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#071523]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-700 shadow-lg shadow-cyan-500/20">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-wide">SootheAI</div>
              <div className="text-xs uppercase tracking-[0.28em] text-cyan-300">
                By APR United
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-white/75 md:flex">
            <a href="#product" className="transition hover:text-cyan-300">
              Product
            </a>
            <a href="#model" className="transition hover:text-cyan-300">
              Business Model
            </a>
            <a href="#opportunity" className="transition hover:text-cyan-300">
              Acquisition
            </a>
            <a href="#contact" className="transition hover:text-cyan-300">
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl gap-14 px-6 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-200">
              AI Mental Wellness Platform • Built for Scale • Acquisition-Ready
            </div>

            <h1 className="mt-7 max-w-4xl text-5xl font-black leading-tight tracking-tight md:text-6xl lg:text-7xl">
              A calm space for your mind, designed as a{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent">
                sellable startup asset
              </span>
              .
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-white/70">
              SootheAI is an AI-powered emotional wellness concept positioned
              for subscription revenue, enterprise wellbeing use cases, and
              long-term digital product expansion.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#opportunity"
                data-ocid="sellable.acquisition_button"
                className="rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-cyan-500/25 transition hover:scale-[1.02]"
              >
                View Acquisition Opportunity
              </a>
              <a
                href="#product"
                data-ocid="sellable.product_button"
                className="rounded-2xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
              >
                Explore Product Story
              </a>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                >
                  <div className="text-2xl font-bold text-cyan-300">
                    {stat.value}
                  </div>
                  <div className="mt-2 text-sm leading-6 text-white/70">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="absolute -inset-6 rounded-[36px] bg-cyan-500/10 blur-3xl" />
            <div className="relative rounded-[32px] border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-xl">
              <div className="rounded-[28px] border border-cyan-400/20 bg-[#09192b] p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="text-sm text-cyan-300">AI Demo Experience</p>
                    <h2 className="mt-1 text-2xl font-bold">Product Preview</h2>
                  </div>
                  <div className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-200">
                    Calm Companion
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {demoMessages.map((msg) => (
                    <div
                      key={msg.text}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-6 ${
                          msg.role === "user"
                            ? "bg-gradient-to-r from-cyan-400 to-blue-600 text-white"
                            : "border border-white/10 bg-white/5 text-white/80"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-3xl border border-amber-300/20 bg-amber-400/[0.08] p-4 text-sm leading-6 text-white/70">
                  <span className="font-semibold text-amber-200">
                    Responsible use notice:
                  </span>{" "}
                  SootheAI is positioned as a wellness support product and is
                  not presented as medical, psychiatric, or emergency care.
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section
          id="product"
          className="border-y border-white/10 bg-white/[0.03]"
        >
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">
                Product Positioning
              </p>
              <h2 className="mt-4 text-3xl font-bold md:text-5xl">
                Why SootheAI feels valuable to buyers
              </h2>
              <p className="mt-5 text-lg leading-8 text-white/70">
                The opportunity is not only the idea. It is the brand, category
                positioning, emotional product story, business model path, and
                the speed at which a buyer can take it live.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-[28px] border border-white/10 bg-[#09192b]/85 p-6"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-700 shadow-lg shadow-cyan-500/20">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-xl font-bold">{feature.title}</h3>
                    <p className="mt-3 leading-7 text-white/70">
                      {feature.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="model" className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-[32px] border border-white/10 bg-gradient-to-br from-cyan-500/10 to-blue-700/10 p-8">
              <div className="flex items-center gap-3 text-cyan-300">
                <BadgeDollarSign className="h-5 w-5" />
                <p className="text-sm uppercase tracking-[0.28em]">
                  Revenue Model
                </p>
              </div>
              <h2 className="mt-4 text-3xl font-bold">
                Multiple monetization paths
              </h2>
              <p className="mt-5 leading-8 text-white/70">
                SootheAI is easy to position as both a direct-to-consumer
                wellness product and an enterprise-facing digital wellbeing
                solution.
              </p>
            </div>

            <div className="grid gap-4">
              {businessModels.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-5"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" />
                  <p className="text-white/80">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/[0.03]">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="rounded-[32px] border border-white/10 bg-[#09192b]/85 p-8">
                <div className="flex items-center gap-3 text-cyan-300">
                  <TrendingUp className="h-5 w-5" />
                  <p className="text-sm uppercase tracking-[0.28em]">
                    Growth Potential
                  </p>
                </div>
                <h2 className="mt-4 text-3xl font-bold">Expansion roadmap</h2>
                <div className="mt-6 space-y-4">
                  {roadmap.map((step) => (
                    <div
                      key={step}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white/80"
                    >
                      {step}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[32px] border border-white/10 bg-[#09192b]/85 p-8">
                <div className="flex items-center gap-3 text-cyan-300">
                  <Sparkles className="h-5 w-5" />
                  <p className="text-sm uppercase tracking-[0.28em]">
                    Why This Category
                  </p>
                </div>
                <h2 className="mt-4 text-3xl font-bold">
                  Mental wellness + AI is a strong story
                </h2>
                <p className="mt-5 leading-8 text-white/70">
                  SootheAI sits at the intersection of emotional wellbeing,
                  conversational AI, and digital health consumer behavior. That
                  makes it attractive as a category bet, even before full
                  product depth is built.
                </p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {[
                    "Strong emotional branding",
                    "Simple SaaS path",
                    "Broad buyer interest",
                    "Fast MVP expansion",
                  ].map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="opportunity"
          className="mx-auto max-w-7xl px-6 py-20 lg:px-8"
        >
          <div className="rounded-[36px] border border-cyan-400/20 bg-gradient-to-r from-cyan-500/10 via-sky-500/10 to-blue-700/10 p-8 md:p-12">
            <div className="grid gap-10 lg:grid-cols-[1fr_0.95fr]">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">
                  Acquisition Opportunity
                </p>
                <h2 className="mt-4 text-4xl font-bold md:text-5xl">
                  SootheAI is available for acquisition.
                </h2>
                <p className="mt-6 max-w-2xl text-lg leading-8 text-white/75">
                  Ideal for operators who want a premium brand in an attractive
                  category with a strong emotional story, polished website
                  positioning, and clear monetization direction.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {[
                    "Brand + naming system",
                    "Website + positioning assets",
                    "Monetization strategy",
                    "Expansion roadmap",
                    "APR United parent-brand support",
                    "Acquisition-ready presentation angle",
                  ].map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 text-white/80"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[30px] border border-white/10 bg-[#09192b]/90 p-7">
                <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">
                  Ideal Buyers
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {buyers.map((buyer) => (
                    <span
                      key={buyer}
                      className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80"
                    >
                      {buyer}
                    </span>
                  ))}
                </div>

                <div className="mt-8 rounded-3xl border border-cyan-400/15 bg-cyan-400/[0.08] p-5">
                  <p className="text-sm text-cyan-200">
                    Suggested positioning line
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    An acquisition-ready AI wellness brand with clear
                    monetization and scalable product direction.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-7xl px-6 pb-20 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[32px] border border-white/10 bg-[#09192b]/85 p-8">
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">
                Brand Origin
              </p>
              <h2 className="mt-4 text-3xl font-bold">Built by APR United</h2>
              <p className="mt-5 leading-8 text-white/70">
                SootheAI is part of APR United, a parent brand focused on
                building scalable digital ventures, startup assets, and
                acquisition-ready product concepts.
              </p>
            </div>

            <div className="rounded-[32px] border border-white/10 bg-white/5 p-8">
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">
                Contact
              </p>
              <h2 className="mt-4 text-3xl font-bold">
                Interested in acquiring SootheAI?
              </h2>
              <p className="mt-5 max-w-2xl leading-8 text-white/70">
                Reach out for acquisition discussions, brand transfer,
                partnership opportunities, or a private walkthrough of the
                startup concept and roadmap.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href="mailto:hello@sootheai.app"
                  data-ocid="sellable.contact_button"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3 font-semibold shadow-lg shadow-cyan-500/20"
                >
                  Contact for Deal <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/#"
                  data-ocid="sellable.brief_button"
                  className="rounded-2xl border border-white/15 bg-white/5 px-6 py-3 font-semibold text-white/90"
                >
                  Download Startup Brief
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
