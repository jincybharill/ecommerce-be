const EventEmitter = require("events");

class MyEventEmitter extends EventEmitter {
  constructor() {
    super();
  }

  userLoggedIn(user) {
    console.log("User from Event", user);
    this.emit("userLoggedIn", user);
  }
}

module.exports = { MyEventEmitter };
