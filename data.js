/* Scatter! game content — 16 kid-friendly lists (ages 7+), 10 prompts each. */
(function () {
  "use strict";

  // The classic 20-letter party-die set. Friendly letters, no Q, U, V, X, Y, Z.
  const LETTERS = [
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "O", "P", "R", "S", "T", "W"
  ];

  const LISTS = [
    {
      id: "animal-parade",
      title: "Animal Parade",
      blurb: "Furry, feathery, and everything in between.",
      tone: "mint",
      questions: [
        "An animal with fur",
        "A farm animal",
        "A sea creature",
        "A bird",
        "A zoo animal",
        "An insect or bug",
        "A pet",
        "An animal that hops",
        "A very fast animal",
        "An animal with a tail"
      ]
    },
    {
      id: "yummy-tummy",
      title: "Yummy in My Tummy",
      blurb: "Tasty treats and everyday eats.",
      tone: "orange",
      questions: [
        "A fruit",
        "A vegetable",
        "A breakfast food",
        "A drink",
        "A snack",
        "A food that is round",
        "Something sweet",
        "A food you eat with a spoon",
        "A pizza topping",
        "A food that is cold"
      ]
    },
    {
      id: "toy-box",
      title: "Toy Box",
      blurb: "Games, toys, and things that bounce.",
      tone: "blue",
      questions: [
        "A toy",
        "A board game",
        "A video game",
        "Something you build with",
        "A stuffed animal",
        "Something that bounces",
        "A toy with wheels",
        "A playground game",
        "Something in a toy shop",
        "A game you play with a ball"
      ]
    },
    {
      id: "places-to-go",
      title: "Places to Go",
      blurb: "Near, far, and all around the world.",
      tone: "yellow",
      questions: [
        "A country",
        "A city",
        "A place with water",
        "A place where you learn",
        "A place to buy things",
        "A place to play outside",
        "A place with animals",
        "A place to eat",
        "A place to sleep",
        "A place that is very cold"
      ]
    },
    {
      id: "everyday-stuff",
      title: "Everyday Stuff",
      blurb: "Things you see and use every day.",
      tone: "pink",
      questions: [
        "Something in a bedroom",
        "Something in a kitchen",
        "Something in a bathroom",
        "Something in a backpack",
        "Something that tells time",
        "Something you plug in",
        "Something with buttons",
        "Something that is soft",
        "Something in a pocket",
        "Something you use to clean"
      ]
    },
    {
      id: "school-days",
      title: "School Days",
      blurb: "Books, pencils, and classroom fun.",
      tone: "lilac",
      questions: [
        "A school subject",
        "Something in a classroom",
        "A book character",
        "Something you write with",
        "A shape in math",
        "A type of book",
        "Something in a library",
        "Something in a school hallway",
        "A person who works at school",
        "Something in a lunchbox"
      ]
    },
    {
      id: "nature-explorers",
      title: "Nature Explorers",
      blurb: "Wild things, weather, and wonderful places.",
      tone: "lime",
      questions: [
        "A flower",
        "A tree",
        "Something in the ocean",
        "Something in the forest",
        "A type of weather",
        "Something in a garden",
        "A type of rock",
        "A month of the year",
        "Something you find at the beach",
        "A land shape, like a mountain"
      ]
    },
    {
      id: "sky-and-space",
      title: "Sky & Space",
      blurb: "Look up! Planets, stars, and flying things.",
      tone: "sky",
      questions: [
        "A planet",
        "Something in space",
        "Something that shines",
        "Something you see at night",
        "A day of the week",
        "Something an astronaut wears",
        "A colour in a rainbow",
        "A space creature",
        "Something with wings",
        "A vehicle that flies"
      ]
    },
    {
      id: "music-and-movies",
      title: "Music & Movies",
      blurb: "Songs to sing and shows to watch.",
      tone: "coral",
      questions: [
        "A musical instrument",
        "A movie",
        "A cartoon character",
        "A type of dance",
        "Something you sing",
        "A type of music",
        "A movie snack",
        "Something in a theater",
        "A person who makes music",
        "A song kids love"
      ]
    },
    {
      id: "story-time",
      title: "Story Time",
      blurb: "Magic, heroes, and make-believe.",
      tone: "teal",
      questions: [
        "A fairy-tale character",
        "A magic thing",
        "A place in a fairy tale",
        "A storybook villain",
        "A royal person",
        "Something a wizard or fairy uses",
        "A make-believe creature",
        "A treasure you might find",
        "Something you would pack for an adventure",
        "A superhero"
      ]
    },
    {
      id: "game-on",
      title: "Game On!",
      blurb: "Sports, prizes, and action words.",
      tone: "orange",
      questions: [
        "A sport",
        "Something you kick",
        "Something you throw",
        "A piece of sports gear",
        "A place to play sports",
        "Something you do in a swimming pool",
        "A sport played on ice or snow",
        "A sports prize or award",
        "Something you wear for sports",
        "A person who plays sports"
      ]
    },
    {
      id: "home-sweet-home",
      title: "Home Sweet Home",
      blurb: "Rooms, chores, and the people around us.",
      tone: "mint",
      questions: [
        "A room in a house",
        "A piece of furniture",
        "Something in a living room",
        "Something in a basement",
        "A family member",
        "A household chore",
        "Something in a garage",
        "A person in your neighbourhood",
        "Something on a wall",
        "Something in a cupboard"
      ]
    },
    {
      id: "wear-it",
      title: "Wear It!",
      blurb: "Clothes, costumes, and cool accessories.",
      tone: "pink",
      questions: [
        "Something you wear on your head",
        "Something you wear on your hands",
        "Something you wear in cold weather",
        "Something you wear at the beach",
        "Something with sleeves",
        "Something you wear to a party",
        "Something in a dress-up box",
        "A piece of jewelry",
        "Something that keeps you dry",
        "A pattern on clothes"
      ]
    },
    {
      id: "party-time",
      title: "Party Time",
      blurb: "Balloons, cake, and birthday surprises.",
      tone: "yellow",
      questions: [
        "A party decoration",
        "A birthday treat",
        "A party game",
        "Something in a goodie bag",
        "Something you blow up",
        "Someone you invite to a party",
        "A birthday cake flavour",
        "Something you open at a party",
        "Something that plays music at a party",
        "A place to have a party"
      ]
    },
    {
      id: "on-the-move",
      title: "On the Move",
      blurb: "Wheels, wings, sails, and tracks.",
      tone: "blue",
      questions: [
        "A vehicle with wheels",
        "A type of boat",
        "Something with an engine",
        "A place where vehicles park",
        "Something on a bicycle",
        "A road sign",
        "A person who drives something",
        "Something that runs on tracks",
        "A way to travel",
        "Something that moves slowly"
      ]
    },
    {
      id: "brain-boosters",
      title: "Brain Boosters",
      blurb: "Silly, speedy, sticky, and smart.",
      tone: "lilac",
      questions: [
        "A colour",
        "Something that is loud",
        "Something that is tiny",
        "Something that is sticky",
        "Something with stripes",
        "Something that is heavy",
        "Something that is funny",
        "Something you can share",
        "Something with a handle",
        "Something shaped like a circle"
      ]
    }
  ];

  window.SCATTER_DATA = { LETTERS, LISTS };
})();
