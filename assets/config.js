// =====================================================================
//  CONFIGURARE – singurul fișier pe care trebuie să-l modifici
// =====================================================================
window.VOTE_CONFIG = {
  // URL-ul aplicației web Google Apps Script (vezi README.md, pasul 2).
  // Cât timp e gol, site-ul rulează în MOD DEMO (voturile se salvează doar
  // în browserul curent, fără email).
  API_URL: "https://script.google.com/macros/s/AKfycbyZMTxMnDMB1SBM2ZIkta60A-MCIMASaX3IIhiN_jjvrIhRKgF7aUdfdUh1RKry1JnV/exec",

  // Domeniul de email acceptat
  EMAIL_DOMAIN: "ofsystems.ro",

  // Data-limită afișată pe pagină (text liber, opțional)
  DEADLINE_TEXT: "Votul se închide pe 19 decembrie, ora 12:00",

  // Opțiunile. "id" trebuie să fie identic cu lista din backend/Code.gs.
  // Pozele pot fi înlocuite cu fotografii proprii (jpg/png) – schimbă doar "img".
  FOOD: [
    { id: "libanez",         name: "Libanez",          img: "img/libanez.svg" },
    { id: "chinezesc",       name: "Chinezesc",        img: "img/chinezesc.svg" },
    { id: "italian",         name: "Italian",          img: "img/italian.svg" },
    { id: "mici",            name: "Mici",             img: "img/mici.svg" },
    { id: "carnaciori",      name: "Cârnăciori",       img: "img/carnaciori.svg" },
    { id: "cartofi_prajiti", name: "Cartofi prăjiți",  img: "img/cartofi_prajiti.svg" },
    { id: "aperitiv",        name: "Aperitiv",         img: "img/aperitiv.svg" },
    { id: "pizza",           name: "Pizza",            img: "img/pizza.svg" },
    { id: "rontaieli",       name: "Ronțăieli",        img: "img/rontaieli.svg" },
    { id: "gratar",          name: "Grătar",           img: "img/gratar.svg" }
  ],
  DRINKS: [
    { id: "bere",          name: "Bere",             img: "img/bere.svg" },
    { id: "vin_rosu",      name: "Vin roșu",         img: "img/vin_rosu.svg" },
    { id: "vin_alb",       name: "Vin alb",          img: "img/vin_alb.svg" },
    { id: "vin_rose",      name: "Vin rosé",         img: "img/vin_rose.svg" },
    { id: "sampanie",      name: "Șampanie / Prosecco", img: "img/sampanie.svg" },
    { id: "vin_fiert",     name: "Vin fiert",        img: "img/vin_fiert.svg" },
    { id: "tuica_palinca", name: "Țuică / Pălincă",  img: "img/tuica_palinca.svg" },
    { id: "whisky",        name: "Whisky",           img: "img/whisky.svg" },
    { id: "vodka",         name: "Vodka",            img: "img/vodka.svg" },
    { id: "gin_tonic",     name: "Gin tonic",        img: "img/gin_tonic.svg" }
  ]
};
