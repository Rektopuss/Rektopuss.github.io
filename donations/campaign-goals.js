(function () {
  'use strict';
  const stepCents = 40000;
  // Shared reveal content for the landing page and OBS overlays.
  const reveals = [
    {
      title: 'Mūsu komanda',
      description: 'Ingars, Mairis, Boriss, Kris Brand un Stasis',
      image: {
        src: 'team-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'Pieci ASV brauciena komandas dalībnieki Floridas saulrieta fonā.'
      }
    },
    {
      title: 'Everglades',
      description: 'Dodamies meklēt krokodilus — cerams, izdosies tos arī nofilmēt!',
      image: {
        src: 'everglades-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'Krokodils Evergleidsas ūdeņos un laiva ar lielu propelleru zilgani violetā krēslā.'
      }
    },
    {
      title: 'SpaceX Launch',
      description: 'Centīsimies nofilmēt SpaceX falcon 9 launch, ja laikapstākļi nepatraucēs',
      image: {
        src: 'spacex-launch-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'SpaceX Falcon 9 raķetes starts Floridā zilgani violetā krēslā.'
      }
    },
    {
      title: 'Florida Panthers',
      description: 'Klātienē dosimies uz vienu no Florida Panthers spēlēm Miami',
      image: {
        src: 'florida-panthers-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'Florida Panthers hokejists uz ledus pilnā arēnā zilgani violetā apgaismojumā.'
      }
    },
    {
      title: 'Pub Golf Amerikā',
      description: 'Katrs bārs – jauna bedrīte. Katrs malks – viens punkts. Uzvar tas, kuram beigās ir vismazāk punktu!',
      image: {
        src: 'pub-golf-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'Visa piecu cilvēku komanda pie bāra letes ar alus glāzi, sarkanu karodziņu, golfa bumbiņu un nūju.'
      }
    },
    {
      title: 'Nakts cope okeānā',
      description: 'Naktī ar noīrētu kuteri dosimies okeānā pie Floridas krastiem ķert tunčus.\nBet kas vēl no dzīlēm iznirs mūsu lukturu gaismā?',
      image: {
        src: 'night-fishing-reveal.jpg',
        width: 1086,
        height: 1448,
        alt: 'Pieci komandas biedri uz laivas klāja mēnessgaismā tur lielu tunci. Tālumā mirdz Floridas piekrastes ugunis.'
      }
    }
  ];
  function milestones(goalCents) {
    const result = [];
    for (let amountCents = stepCents; amountCents < goalCents; amountCents += stepCents) {
      result.push({ amountCents, label: (result.length + 1) + '. noslēpums' });
    }
    result.push({ amountCents: goalCents, label: 'Florida!' });
    return result;
  }
  function reveal(index, count) {
    return index === count - 1
      ? { title: 'Florida!', description: 'Kopā sasniegts brauciena mērķis!' }
      : reveals[index] || { title: 'Atklājums ' + (index + 1), description: 'Vēl viens Florida piedzīvojums.' };
  }
  function progress(goalCents, total) {
    const goals = milestones(goalCents);
    const completed = goals.filter(goal => goal.amountCents <= total).length;
    const next = goals[completed];
    const previous = completed ? goals[completed - 1].amountCents : 0;
    const target = next ? next.amountCents - previous : 0;
    const collected = next ? Math.max(0, total - previous) : 0;
    return { goals, completed, next, collected, target, remaining: next ? next.amountCents - total : 0 };
  }
  window.DonationGoals = { stepCents, milestones, reveal, progress };
})();
