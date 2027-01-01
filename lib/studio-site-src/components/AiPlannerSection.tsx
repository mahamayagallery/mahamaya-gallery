import { Aperture, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { FormEvent, useState } from 'react';
import { AiShootPlan } from '../data/studioContent';

interface AiPlannerSectionProps {
  onApplyPlanToBooking: (brief: {
    service: string;
    location: string;
    notes: string;
  }) => void;
}

const CELEBRATIONS = [
  'Indian Wedding',
  'Coastal Pre-Wedding',
  'Haldi & Mehndi',
  'Ring Ceremony',
  'Bridal Couture Portrait',
];

const SETTINGS = [
  'Puri Sea Beach Sunrise',
  'Heritage Temple Corridor',
  'Coastal Resort Lawns',
  'Indoor Warm Studio Set',
];

const MOODS = [
  'Candid & Emotional',
  'Royal Editorial',
  'Vibrant Traditional',
  'Moody 4K Cinema',
];

export function AiPlannerSection({ onApplyPlanToBooking }: AiPlannerSectionProps) {
  const [celebration, setCelebration] = useState(CELEBRATIONS[0]);
  const [setting, setSetting] = useState(SETTINGS[0]);
  const [mood, setMood] = useState(MOODS[0]);
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiShootPlan | null>(null);

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai/shoot-planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ celebration, setting, mood, customNotes }),
      });
      const data = (await response.json()) as { plan?: AiShootPlan; error?: string };
      if (!response.ok || !data.plan) {
        throw new Error(data.error || 'Unable to generate shoot concept right now.');
      }
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Shoot Planner.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="planner" className="border-b border-white/10 bg-[#070709] py-20 lg:py-28">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Controls */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
              Interactive Shoot Planner
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
              Design Your Custom Puri Shoot Blueprint
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A39E93]">
              Choose your celebration, backdrop, and aesthetic mood. Our AI creative director
              crafts a bespoke golden-hour schedule, wardrobe palette, and signature shot list
              tailored to Odisha light.
            </p>

            <form onSubmit={handleGenerate} className="mt-8 space-y-5">
              <div>
                <label htmlFor="ai-celebration" className="block text-xs font-medium text-[#D5D0C5]">
                  Celebration
                </label>
                <select
                  id="ai-celebration"
                  value={celebration}
                  onChange={(e) => setCelebration(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#101014] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                >
                  {CELEBRATIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ai-setting" className="block text-xs font-medium text-[#D5D0C5]">
                    Setting
                  </label>
                  <select
                    id="ai-setting"
                    value={setting}
                    onChange={(e) => setSetting(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#101014] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                  >
                    {SETTINGS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ai-mood" className="block text-xs font-medium text-[#D5D0C5]">
                    Visual Mood
                  </label>
                  <select
                    id="ai-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#101014] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                  >
                    {MOODS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ai-notes" className="block text-xs font-medium text-[#D5D0C5]">
                  Optional Wardrobe or Ritual Notes
                </label>
                <input
                  id="ai-notes"
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="e.g. Crimson Banarasi saree, Konark sunrise drive..."
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#101014] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-5 py-3 text-sm font-semibold text-[#070709] transition-colors hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Composing Blueprint...</span>
                  </>
                ) : (
                  <>
                    <Aperture className="h-4 w-4" />
                    <span>Generate Shoot Blueprint</span>
                  </>
                )}
              </button>

              {error && (
                <p role="alert" className="text-xs text-rose-400">
                  {error}
                </p>
              )}
            </form>
          </div>

          {/* Right Output Stage */}
          <div className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#101014] p-6 sm:p-8">
              {plan ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  data-testid="ai-plan-result"
                  className="space-y-6"
                >
                  <div className="border-b border-white/10 pb-5">
                    <p className="text-xs text-[#D4A853]">
                      {celebration} · {setting}
                    </p>
                    <h3 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB]">
                      {plan.conceptTitle}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A39E93]">
                      {plan.aestheticNotes}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-[#D5D0C5]">Golden-Hour Timing</p>
                      <p className="mt-1.5 text-sm text-[#F5F2EB]">{plan.goldenHourWindow}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#D5D0C5]">Wardrobe &amp; Color Palette</p>
                      <p className="mt-1.5 text-sm text-[#A39E93]">
                        {(plan.wardrobePalette || []).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#D5D0C5]">Signature Shot List</p>
                    <ul className="mt-3 space-y-2.5 border-t border-white/10 pt-3 text-sm text-[#E2DFD7]">
                      {(plan.signatureShots || []).map((shot, idx) => (
                        <li key={idx} className="flex items-baseline gap-3">
                          <span className="font-mono text-xs tabular-nums text-[#D4A853]">
                            0{idx + 1}.
                          </span>
                          <span>{shot}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                    <div className="text-xs text-[#A39E93]">
                      Recommended:{' '}
                      <span className="font-medium text-[#F5F2EB]">{plan.recommendedService}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyPlanToBooking({
                          service: plan.recommendedService,
                          location: setting,
                          notes: `Concept: ${plan.conceptTitle} (${mood}). ${plan.goldenHourWindow}`,
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-md border border-[#D4A853] px-4 py-2 text-xs font-semibold text-[#D4A853] transition-colors hover:bg-[#D4A853] hover:text-[#070709] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Apply Brief to Booking</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex h-full min-h-[320px] flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#D4A853]">Editorial Blueprint Preview</p>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-[#F5F2EB]">
                      Ready to plan your session light, wardrobe &amp; frames
                    </h3>
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#A39E93]">
                      Select your celebration style on the left and generate a custom Mahamaya
                      Studio shoot blueprint—complete with Puri sunrise/sunset timing, color
                      pairing suggestions, and a 4-frame director shot list.
                    </p>
                  </div>

                  <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 text-xs text-[#A39E93] sm:grid-cols-3">
                    <div>
                      <p className="font-mono text-[#D4A853]">01 · Light</p>
                      <p className="mt-1">Bay of Bengal dawn &amp; warm twilight timing</p>
                    </div>
                    <div>
                      <p className="font-mono text-[#D4A853]">02 · Palette</p>
                      <p className="mt-1">Silk, marigold, crimson &amp; coastal neutrals</p>
                    </div>
                    <div>
                      <p className="font-mono text-[#D4A853]">03 · Frames</p>
                      <p className="mt-1">4K cinema &amp; 85mm full-frame composition cues</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
