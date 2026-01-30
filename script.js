// ====== Firebase Setup ======
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getDatabase, ref, set, push, onValue, update } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "xxxx",
  appId: "xxxx"
};


const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ====== DOM Elements ======
const screens = document.querySelectorAll(".screen");
const joinScreen = document.getElementById("join-screen");
const infoScreen = document.getElementById("info-screen");
const answerScreen = document.getElementById("answer-screen");
const discussionScreen = document.getElementById("discussion-screen");
const voteScreen = document.getElementById("vote-screen");

const joinBtn = document.getElementById("join-btn");
const createBtn = document.getElementById("create-btn");
const infoContinueBtn = document.getElementById("info-continue-btn");
const submitAnswerBtn = document.getElementById("submit-answer-btn");
const toVoteBtn = document.getElementById("to-vote-btn");

const nameInput = document.getElementById("name-input");
const roomInput = document.getElementById("room-input");

const categoryText = document.getElementById("category-text");
const infoText = document.getElementById("info-text");
const answerInput = document.getElementById("answer-input");

const responsesContainer = document.getElementById("responses-container");
const voteContainer = document.getElementById("vote-container");

// ====== Game Data ======
let playerName;
let roomCode;
let category = "";
let concept = "";
let role = "";
let players = []; // live list from database
let answers = {}; // live answers

// ====== Category Dataset ======
const categories = {
  "Locations/Places": ["Beach","Grocery Store","Park","Zoo","Library","School","England","Kitchen","Hospital","Hotel","Airport","Mount Rushmore","Disneyworld","Apartment","Eiffel Tower","Backyard","Bakery","Treehouse"],
  "School": ["Notebook","Pen","Math","Recess","Homework","Teacher","Desk","Lunch","Textbook","Gym Class","Essay","Geometry","School Paper","School Mascot","Chemistry","Debate Club","Whiteboard"],
  "Movies": ["Star Wars","The Wizard of Oz","Toy Story","Home Alone","Austin Powers","Jurassic Park","Superman","The Matrix","Forrest Gump","The Godfather","Alien","The Avengers","Joker","Coco","Mad Max: Fury Road"],
  "Famous People": ["Elvis","Albert Einstein","LeBron James","Lady Gaga","Barack Obama","Miley Cyrus","Jimmy Fallon","Walt Disney","Daniel Radcliffe","Gandhi","Brad Pitt","Kobe Bryant","Katy Perry","Leonardo da Vinci"],
  "Hobbies/Activities": ["Reading","Football","Drawing","Board Games","Dancing","Gardening","Fishing","Karaoke","Disc Golf","Mountain Biking","DJing","Cosplay","Birdwatching","Podcasting"],
  "Family Mode": ["Animals","Food","Playtime","World"]
};

// ====== Utility Functions ======
function showScreen(screen){
  screens.forEach(s => s.classList.remove("active"));
  screen.classList.add("active");
}

function randomCategoryConcept(){
  const catNames = Object.keys(categories);
  category = catNames[Math.floor(Math.random() * catNames.length)];
  const concepts = categories[category];
  concept = concepts[Math.floor(Math.random() * concepts.length)];
}

function getRoleInfoText(role){
  switch(role){
    case "full": return concept;
    case "vague": return "Something related to the category...";
    case "categoryOnly": return "You only know the category.";
    default: return "";
  }
}

// ====== Firebase Helpers ======
function joinRoom(){
  const roomRef = ref(db, `rooms/${roomCode}/players/${playerName}`);
  set(roomRef, {name: playerName, role: "", answer: ""});
}

function updateRole(r){
  role = r;
  const roleRef = ref(db, `rooms/${roomCode}/players/${playerName}`);
  update(roleRef, {role});
}

function submitAnswer(answer){
  const ansRef = ref(db, `rooms/${roomCode}/players/${playerName}`);
  update(ansRef, {answer});
}

// ====== Realtime Listeners ======
function listenRoom(){
  const roomRef = ref(db, `rooms/${roomCode}/players`);
  onValue(roomRef, (snapshot)=>{
    const data = snapshot.val();
    if(!data) return;
    players = Object.values(data);

    // Check if all answers submitted
    answers = {};
    players.forEach(p => { answers[p.name] = p.answer || ""; });
    const allAnswered = players.every(p => p.answer && p.answer !== "");
    if(allAnswered) showDiscussion();
  });
}

// ====== Event Handlers ======

// Join Game
joinBtn.addEventListener("click", ()=>{
  if(!nameInput.value || !roomInput.value) return alert("Enter name + room");
  playerName = nameInput.value.trim();
  roomCode = roomInput.value.trim();
  joinRoom();
  listenRoom();
  showScreen(infoScreen);

  // If host (first player) pick category/concept and assign roles
  const roomRef = ref(db, `rooms/${roomCode}/players`);
  onValue(roomRef, (snapshot)=>{
    const data = snapshot.val();
    if(Object.keys(data).length===1){ // host
      randomCategoryConcept();
      const playerNames = Object.keys(data);
      // Assign roles: first=categoryOnly, second=vague, rest=full
      playerNames.forEach((p,i)=>{
        let r = i===0?"categoryOnly": i===1?"vague":"full";
        const rRef = ref(db, `rooms/${roomCode}/players/${p}`);
        update(rRef,{role:r});
        if(p===playerName) role = r;
      });
      categoryText.textContent = category;
      infoText.textContent = getRoleInfoText(role);
    } else {
      // wait for category and roles to appear
      onValue(ref(db, `rooms/${roomCode}`), snap=>{
        const roomData = snap.val();
        if(roomData && roomData.players && roomData.players[playerName] && roomData.players[playerName].role){
          role = roomData.players[playerName].role;
          category = roomData.category || category;
          concept = roomData.concept || concept;
          categoryText.textContent = category;
          infoText.textContent = getRoleInfoText(role);
        }
      });
    }
  });
});

// Continue to Answer Screen
infoContinueBtn.addEventListener("click", ()=>{
  showScreen(answerScreen);
});

// Submit Answer
submitAnswerBtn.addEventListener("click", ()=>{
  const ans = answerInput.value.trim();
  if(!ans) return alert("Type your answer!");
  submitAnswer(ans);
});

// Show Discussion Screen
function showDiscussion(){
  responsesContainer.innerHTML = "";
  players.forEach(p=>{
    const card = document.createElement("div");
    card.classList.add("card");
    card.textContent = `"${p.answer}"`;
    responsesContainer.appendChild(card);
  });
  showScreen(discussionScreen);
}

// Voting
toVoteBtn.addEventListener("click", ()=>{
  voteContainer.innerHTML="";
  players.forEach(p=>{
    const btn = document.createElement("button");
    btn.textContent = p.name;
    btn.addEventListener("click", ()=>{
      const voteRef = ref(db, `rooms/${roomCode}/votes/${playerName}`);
      set(voteRef, p.name);
      alert(`${p.name} was voted! (Vote counting not implemented)`);
      location.reload();
    });
    voteContainer.appendChild(btn);
  });
  showScreen(voteScreen);
});
