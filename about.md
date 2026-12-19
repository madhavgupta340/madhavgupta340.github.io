---
title: About
permalink: /about/
description: About Madhav Gupta, a 19-year-old physics student at TUM in Munich.
lead: Physics student, tennis player, and a bit of a nerd.
---

I’m Madhav. I’m 19 and in my first semester of physics at the Technical University of Munich, which right now mostly means lectures, problem sheets, and slowly realising how much there is to learn.

I’m a bit of a nerd. Physics is the main thing at the moment, but I also like building software. So far that’s [PaperTrade]({{ '/projects/papertrade/' | relative_url }}), an app for practising investing with pretend money, [ChainBridge]({{ '/projects/chainbridge/' | relative_url }}), a blockchain project from the TUM Blockchain & AI Hackathon, and the [Dash0 Migrator]({{ '/projects/dash0-migrator/' | relative_url }}), which came 3rd at THINC! Hack Munich.

## Outside of that

**Tennis.** The best excuse to close the laptop for a few hours.

**GIFs.** I’m genuinely good at texting in GIFs. If a chat app only let me reply with GIFs, I’d be completely fine. Possibly better.

**Staying chill.** I’m pretty relaxed most of the time. Unless you get me started on something nerdy.

## A small physics toy

A double pendulum: two rods, two weights, and no simple formula for where it goes next. It’s simulated live in your browser from the equations of motion. Drag a weight to a new spot and let go, then add a twin that starts just 0.001° away and watch the two split up. That’s chaos.

<figure class="pendulum" data-pendulum>
  <canvas width="200" height="140" tabindex="0" aria-label="Double pendulum simulation. Drag a weight to move it, or use the arrow keys while paused."></canvas>
  <figcaption>
    <span class="pendulum__readout" data-pend-readout aria-hidden="true"></span>
    <span class="pendulum__controls">
      <button type="button" class="pendulum__btn" data-pend-run aria-pressed="false">▶ Release</button>
      <button type="button" class="pendulum__btn" data-pend-twin>+ Add a twin</button>
      <button type="button" class="pendulum__btn" data-pend-reset>↺ Reset</button>
    </span>
    <span class="pendulum__status" data-pend-status role="status"></span>
  </figcaption>
</figure>
<script src="{{ '/assets/js/pendulum.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

## The little one in the corner

That’s pixel me. It plays tennis, lifts, practises piano, sends GIFs, and occasionally gets hit on the head by a falling apple (Newton would get it). Click it to see what it does next, or pause it whenever you like.

## Say hi

The easiest way to reach me is by [email](mailto:{{ site.author.email }}). There’s more on the [contact page]({{ '/contact/' | relative_url }}).
