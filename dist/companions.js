(() => {
  "use strict";

  const pets = [
    {
      id: "dog",
      name: "Pip",
      species: "Little dog · Scent Scout",
      threshold: 1,
      skillName: "Sniff Out",
      skillDesc: "Sniffs away 1 tricky wrong choice (2 uses per room).",
      quotes: {
        idle: "Ready to sniff out clues with you!",
        happy: "Woof! Tail-wagging brilliant!",
        comfort: "Arf! Shake off the snow and try another!",
        skill: "Woof! That choice smells fishy—crossed it out!"
      }
    },
    {
      id: "owl",
      name: "Hoot",
      species: "Owl · Library Sage",
      threshold: 6,
      skillName: "Wise Hint",
      skillDesc: "Highlights key clue words and whispers a hint (2 uses per room).",
      quotes: {
        idle: "Hoo-hoo! Look closely at the words around the gap.",
        happy: "Hoo-ray! Wise eyes!",
        comfort: "Take your time—every owl learns feather by feather.",
        skill: "Hoo! Follow the glowing clue words!"
      }
    },
    {
      id: "rabbit",
      name: "Clover",
      species: "Rabbit · Lucky Hopper",
      threshold: 12,
      skillName: "Lucky Hop",
      skillDesc: "Guards your Lumi spark streak & hops past 1 wrong choice (2 uses per room).",
      quotes: {
        idle: "Ears up! Lucky stars are watching.",
        happy: "Hop-hop hooray! Keep shining!",
        comfort: "A tiny stumble is part of every adventure!",
        skill: "Boing! Your streak is shielded and one trap is gone!"
      }
    },
    {
      id: "fox",
      name: "Ember",
      species: "Little fox · Starlight Guide",
      threshold: 18,
      skillName: "Foxfire Glow",
      skillDesc: "Lights up clues, opens Chinese gloss & clears 1 wrong choice (2 uses per room).",
      quotes: {
        idle: "My lantern tail glows brighter with every answer!",
        happy: "Pure starlight! Look at us go!",
        comfort: "Even bright stars flicker—let’s try once more!",
        skill: "Foxfire glow! Clues lit and one trap cleared!"
      }
    }
  ];

  const key = "boo-word.v3.companion";

  window.BOO_COMPANIONS = function createCollection({ solved, element, art, button, label, storageWarning }) {
    let preference = null;
    try { preference = localStorage.getItem(key); }
    catch { storageWarning(); }

    function equipped() {
      if (preference === "none") return null;
      const pet = pets.find(item => item.id === (preference || "dog"));
      return pet && solved.size >= pet.threshold ? pet : null;
    }

    function portrait(pet) {
      const frame = element("span", "pet-portrait");
      frame.setAttribute("aria-hidden", "true");
      frame.append(art("pet-" + pet.id), element("span", "pet-initial", pet.name[0]));
      return frame;
    }

    function badge() {
      const pet = equipped();
      if (!pet) return null;
      const node = element("div", "pet-badge");
      node.append(portrait(pet), element("span", "", pet.name + " · " + pet.skillName));
      return node;
    }

    function roomCard({ chargesLeft = 0, usedThisTurn = false, answered = false, shielded = false, mood = "idle", customLine = "", onUseSkill }) {
      const pet = equipped();
      if (!pet) return null;
      const card = element("aside", "companion-room-card");
      card.dataset.mood = mood;
      card.setAttribute("aria-label", pet.name + " companion helper");

      const avatar = portrait(pet);
      avatar.classList.add("companion-room-avatar");

      const info = element("div", "companion-room-body");
      const head = element("div", "companion-room-head");
      head.append(element("strong", "companion-room-name", pet.name),
        element("span", "companion-skill-tag", pet.skillName + (shielded ? " · Shield active" : "")));

      const speech = element("p", "companion-speech", customLine || pet.quotes[mood] || pet.quotes.idle);
      info.append(head, speech);

      if (!answered) {
        if (usedThisTurn) {
          info.append(element("span", "companion-used", "✦ " + pet.name + " helped on this question"));
        } else if (chargesLeft > 0 && typeof onUseSkill === "function") {
          const trigger = button("Ask " + pet.name + " · " + pet.skillName + " (" + chargesLeft + ")", "companion-skill-btn", () => onUseSkill(pet));
          info.append(trigger);
        } else {
          info.append(element("span", "companion-used", pet.name + " is cheering you on"));
        }
      }

      card.append(avatar, info);
      return card;
    }

    function gallery(onChange) {
      const panel = element("section", "panel pet-page");
      panel.append(
        label("Your travelling friends"),
        element("h1", "", "Companions"),
        element("p", "quiet", "Each story answer brings a friend closer. Your chosen companion joins you inside every puzzle room with a helpful gift!")
      );
      const list = element("ul", "pet-gallery");
      const selected = equipped();
      pets.forEach(pet => {
        const unlocked = solved.size >= pet.threshold;
        const item = element("li", "pet-sheet");
        item.dataset.locked = String(!unlocked);
        item.dataset.selected = String(pet === selected);
        const target = pet.threshold + (pet.threshold === 1 ? " story answer" : " story answers");
        item.append(portrait(pet), label(pet.species), element("h2", "", pet.name));
        const power = element("p", "pet-power");
        power.append(element("strong", "", "✦ " + pet.skillName + ": "), element("span", "", pet.skillDesc));
        item.append(power);
        if (unlocked) {
          const active = pet === selected;
          const toggle = button(active ? "Let " + pet.name + " rest" : "Travel with " + pet.name, active ? "primary" : "secondary", () => {
            preference = active ? "none" : pet.id;
            try { localStorage.setItem(key, preference); }
            catch { storageWarning(); }
            onChange(pet.id);
          });
          toggle.dataset.pet = pet.id;
          toggle.setAttribute("aria-pressed", String(active));
          item.append(element("p", "pet-state", active ? "Travelling with you" : "Ready to join you"), toggle);
        } else {
          item.append(element("p", "pet-state", "Unlock at " + target), element("small", "quiet", Math.min(solved.size, pet.threshold) + " / " + pet.threshold));
        }
        list.append(item);
      });
      panel.append(list);
      return panel;
    }

    function unlockedSince(before) {
      return pets.filter(pet => before < pet.threshold && solved.size >= pet.threshold);
    }

    return { badge, gallery, unlockedSince, active: equipped, roomCard };
  };
})();
