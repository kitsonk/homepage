---
title: "The Demise of Deno"
description: Reflections on the life and untimely demise of Deno.
date: 2026-12-02T12:00:00+11:00
hero: /posts/demise-of-deno/hero.jpg
summary: >
  Deno will always be a part of me and while the team have moved into
  Cloudflare, this is yet again a time in my life where the best didn't win.
tags:
  - deno
  - work
  - work culture
author: kitsonk
---

Deno will always be a part of me and while the team have moved into Cloudflare,
this is yet again a time in my life where the best didn't win.

![A funeral for Deno the dinosaur](/posts/demise-of-deno/hero.jpg)

## Pre History

The first time, was with Dojo Toolkit. I started contributing to Dojo in the 1.4
era. It was true that jQuery and MooTools were already pretty big, but IBM had
selected Dojo Toolkit for its web interfaces and there was a moment where Dojo
could have gone really big. Dojo's Dijit were web components before web
components were a thing. I took over the project lead for Dojo 2, but Dojo 2 was
too little too late as Angular and React were coming on the scene.

## Birth

Years passed, I moved to Australia, started back at consulting again, but I
needed my hobbies. I heard about the announcement of Deno by Ryan Dahl and I was
all for it. It was exciting, especially embracing TypeScript. I had fallen in
love with TypeScript with Dojo 2 which had let me get to know Ander's and the
team at Microsoft decently well, and to see a runtime that treated it as a
first-class citizen was exciting.

Within two weeks of the announcement, I had my first PR accepted. I got involved
quickly and I reached out to Ryan letting him know that my son was being born in
August of 2018 and I had nothing better to do with my spare cycles than
contribute to Deno during my parental leave.

A lot of us early contributors, including Bert, Bartek and Luca, were having a
great time. Towards the end of the year, it was becoming clear that Deno needed
its own eco-system of higher-order frameworks if it was ever going to establish
itself and so I wrote oak to have a Deno "native" koa/Express.js type of
middleware server framework. In February 2019 I conviced Ryan to speak with me
at TSConf in Seattle which was the first time him and I got to meet in person.
It was exciting, we were making a difference and I was getting more and more
excited.

Ryan and Bert started paying Bartek and Luca out of their pockets as they
started to seek funding. While still in my spare time I had become a major
contributor to Deno, heavily working the TypeScript integration and pipeline.
The vision was clear, we were going to focus on web standards and have a
batteries included development platform and runtime. Ryan extended that vision
to edge compute, where the Deno runtime would be a full local environment and
you could run that same code in the cloud and Deno Deploy was born.

After the seed funding landed, Ryan convinced me to come work for him. I was
employee #3. My focus started to shift towards rounding out that local developer
experience. I took over the VSCode extension, but also start working on the
language server integrated into the runtime. The wider team too started
integrating linters, formatting, documentation tooling, etc. We wanted an
ecosystem where you could generate documentation from your code locally or when
you published or shared your code online.

## Leaving

I left Deno on the best of terms all things considered. I was lonely and
stressed. Being located in Australia isolated me from where all the decisions
were being made. To actively participate in the future and direction of Deno, I
needed to be up at 1AM. If I had been happy to sit in the corner and crank out
features, that would have been great, but I wanted more and Deno needed more,
and I couldn't give it.

Ryan tried to talk me out of it, a couple times, but I went to the first all
hands for Deno in Croatia, having already decided to move on, and had a great
time. Ryan stressed with me how great it was and I told him that was exactly the
problem. Getting to work with everyone for a couple of days in the same timezone
and even the same room was totally energising, but something that was going to
fade and frustrate me when I went back to Australia. Moving back to the US or
the UK was just not going to work for my family or me, and so I had to say
goodbye. Ryan finally understood.

## The inevitable sadness of reality

We had lots of internal debates about how to deal with Node.js compatability.
There was a lot of pressure, both externally and internally, to be able to
co-exist with the Node.js ecosystem. I was pretty opposed to it, I felt it was a
slippery slope that would distract resources and stop moving the platform
forward. After the annoucement of the demise of Deno,
[Ryan even said](https://news.ycombinator.com/item?id=50023277) that Deno had
been "sucked into the gravity well of node compatibility." When we embarked down
that path, Ryan tried to convince me that it was existential for Deno to start
chasing Node.js compatibility. It was actually prescient, the Deno runtime, even
with all the best ideas in the world, wasn't going to survive.

Then came March-ageddon. Having been outside Deno for a couple years and off in
my own little world, my social feeds got surprise flooded 18 March with a load
of departures. It was clear Deno was in trouble. While I didn't know any real
details and I didn't press for any, it looked like Stage 4 funding cancer to me.

Through all it though, I still loved Deno. Yes, there was a part of me in there,
but everything was just that bit easier in Deno, even in the era of the rise of
AI coding agent. One of my favourite "secret" features was that my coding
harness of choice, [omp](https://omp.sh/) supported hooking into the Deno
language server built into the runtime. That meant my agent could totally access
things like refactoring. I worked to improve skills to teach it how to run
`deno doc` and get structured documentation for stuff directly from code. It
_just worked_.

My biggest issue was that post March-ageddon, Fresh 2 development had stalled
and it was quickly showing its age. I guessed Deno was on life-support now, but
I was still sticking with it, but had to look at alternative frameworks for my
pet project apps and I landed on Astro. Astro works really well under Deno and
Deno even formats `.astro` files.

There were even more signals though, Bun getting acquired by Anthropic was a big
one. It was making it clear, the value in JavaScript/TypeScript runtimes was not
in being an alternative to Node.js. Node.js had awoken, somewhat provoked by
Deno and Bun, and neither served a legitimate purpose anymore. My view is that
Bun has simply become Claude Code's runtime. It will serve no other master.

That meant either Deno would need another purpose, quickly, or it would die.

## Untimely demise

It died, but in a bit of a strange way. Ryan, in my view, is a builder of better
mouse traps, but once he builds the better mouse trap, he doesn't have the
temperment to hang around for too long. Node.js was a actually a better mouse
trap of "dumb" blocking HTTP servers. Deno was a better Node.js mousetrap. Deno
Deploy was a better edge worker. JSR was a better package ecosystem. Celld was
better edge persistence. Ry likes to solve problems and fix things he feels are
"wrong". While he cares about the larger community and ecosystem, it isn't what
drives him.

Honestly, no matter how much I love Deno, Cloudflare is the best place for him,
Bert and the rest of the team. They can focus on fixing hard problems but have
an organisation that can continue to carry the long term load of the
consequences of fixing those problems.

It has left me longing for my little all in one, well formed, runtime. But I
have migrated most of my pet projects to a refreshed Node.js eco-system which
while it ain't perfect, if you know what you are doing is a lot better than it
was when I left it for Deno Land back almost a decade ago.

Also, I hate to say it, majoring in DX isn't how you win in the rise of agentic
coding. We have to give agents tools that work for them and have toolchains that
inform agents what is good and bad. You tell an agent how to approach a problem,
it will go assemble its own toolkit to accomplish it, or even build it own
tools. That is a major shift and really a problem Deno ultimately wasn't
positioned to win, so I don't blame Ryan, Bert and team to moving onto other
problems.
