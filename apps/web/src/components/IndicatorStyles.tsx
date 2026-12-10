"use client";

import { motion } from "framer-motion";
import { Check, EyeOff, MonitorSmartphone, MousePointerClick } from "lucide-react";

const WAVE = [5, 9, 14, 10, 16, 12, 8, 13, 7, 4];

function MiniWave({ animated }: { animated?: boolean }) {
  return (
    <div className="flex items-center gap-[2.5px]">
      {WAVE.map((h, i) => (
        <motion.span
          key={i}
          className="w-[2.5px] rounded-full bg-white"
          initial={{ height: h }}
          animate={animated ? { height: [h, Math.max(4, 18 - h), h] } : undefined}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.07, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function ScreenMock({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[220px] rounded-xl overflow-hidden border border-white/[0.08] bg-[#0B0C12]">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(100% 70% at 50% 0%, rgba(255,255,255,0.06) 0%, rgba(11,12,18,0) 60%)",
        }}
      />
      {/* faux app window */}
      <div className="absolute left-[12%] right-[12%] top-[56px] bottom-[52px] rounded-lg bg-[#111218] border border-white/[0.07] p-4 space-y-2">
        <div className="h-2 w-2/3 rounded bg-white/10" />
        <div className="h-2 w-1/2 rounded bg-white/[0.07]" />
        <div className="h-2 w-3/5 rounded bg-white/[0.07]" />
      </div>
      <div className="absolute bottom-0 inset-x-0 h-[12px] bg-white/[0.04] border-t border-white/[0.06]" />
      {children}
    </div>
  );
}

export function IndicatorStyles() {
  return (
    <section id="notch" className="py-20 border-t border-white/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end mb-10">
          <div>
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#969BB0] mb-2">
              New · Notch mode
            </p>
            <h2 className="font-display text-[40px] md:text-[50px] leading-[1.06] text-[#F5F6FA]">
              A notch for Windows.
            </h2>
          </div>
          <p className="text-[15px] leading-relaxed text-[#969BB0] md:pb-2">
            Pick how BetterWispr shows it&apos;s listening. The notch hangs from the top of your
            screen and grows while you talk. The capsule floats just above the taskbar. Neither one
            ever takes focus from the app you&apos;re typing in.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl bg-[#111218] border border-white/[0.08] p-5">
            <ScreenMock>
              <div className="absolute top-0 left-1/2 -translate-x-1/2">
                <motion.div
                  className="notch relative bg-black h-[34px] px-4 flex items-center justify-between gap-3"
                  initial={{ width: 150 }}
                  whileInView={{ width: [150, 250, 250, 150] }}
                  viewport={{ once: false, amount: 0.6 }}
                  transition={{ duration: 5, times: [0, 0.15, 0.8, 1], repeat: Infinity, ease: [0.32, 0.72, 0, 1] }}
                >
                  <span aria-hidden className="notch-ear notch-ear-left" />
                  <span aria-hidden className="notch-ear notch-ear-right" />
                  <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
                  <MiniWave animated />
                  <span className="font-mono-code text-[10px] text-white/50 shrink-0">2.4s</span>
                </motion.div>
              </div>
            </ScreenMock>
            <div className="mt-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-[17px] font-semibold text-[#F5F6FA]">Notch</h3>
                <p className="text-[13.5px] text-[#969BB0] mt-1">
                  Lives at the top edge, out of the way of your taskbar and docked windows.
                </p>
              </div>
              <span className="shrink-0 font-mono-code text-[10.5px] px-2 py-0.5 rounded bg-[#10B981]/10 border border-[#10B981]/25 text-[#10B981]">
                New
              </span>
            </div>
          </article>

          <article className="rounded-2xl bg-[#111218] border border-white/[0.08] p-5">
            <ScreenMock>
              <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 w-[210px] h-[34px] rounded-full bg-[#141519] border border-white/15 px-3.5 flex items-center justify-between shadow-[0_10px_28px_rgba(0,0,0,0.5)]">
                <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
                <MiniWave animated />
                <span className="font-mono-code text-[10px] text-white/50">2.4s</span>
              </div>
            </ScreenMock>
            <div className="mt-5">
              <h3 className="text-[17px] font-semibold text-[#F5F6FA]">Capsule</h3>
              <p className="text-[13.5px] text-[#969BB0] mt-1">
                The classic floating pill, bottom-center, right where your eyes already are.
              </p>
            </div>
          </article>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { icon: MousePointerClick, text: "Never steals focus. Your text lands in the right app." },
            { icon: MonitorSmartphone, text: "Follows your cursor across multiple monitors." },
            { icon: EyeOff, text: "Hides itself the moment your text is pasted." },
          ].map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-[#0D0E14] px-4 py-3 text-[13px] text-[#D4D7E5]"
            >
              <Icon className="h-4 w-4 mt-0.5 text-[#10B981] shrink-0" />
              {text}
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-[#969BB0]">
          <Check className="h-3.5 w-3.5 text-[#10B981]" />
          Switch any time in Settings → Dictation Overlay.
        </p>
      </div>
    </section>
  );
}
