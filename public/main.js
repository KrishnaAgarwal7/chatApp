const socket = io()
const totalOnline = document.getElementById('active-clients')
const messageContainer = document.getElementById('message-container')
const userName = document.getElementById('user-name')
const messageForm = document.getElementById('form-message')
const messageInput = document.getElementById('input-message')

const campersToggle = document.querySelector('.campers-toggle')
campersToggle.addEventListener('click', () => {
  const open = campersToggle.getAttribute('aria-expanded') === 'true'
  campersToggle.setAttribute('aria-expanded', String(!open))
})

const params = new URLSearchParams(window.location.search)
const room = params.get("room")
const name = params.get("name")
document.getElementById('myRoom').innerText = room;
socket.emit('enter-room' , {
  room,
  name
})
userName.value = name
messageForm.addEventListener('submit' , (e)=>{
   e.preventDefault()
   sendMessage();
})
socket.on("room-users" , (users)=>{
  const list = document.getElementById('user-list')
  campersToggle.textContent = `Campers (${users.length})`
  list.replaceChildren(...users.map(user => {
    const item = document.createElement('li')
    item.textContent = '🟢 ' + user.name
    return item
  }))
})


socket.on('total-clients' , (data)=>{
  totalOnline.innerText = `Total Online: ${data}`
})

function sendMessage() {
  if(messageInput.value === '') return
  if(userName.value ==='') {
    alert("Enter your name")
    return
  }
  console.log(messageInput)
  const data = {
    name:userName.value,
    message: messageInput.value,
    dateTime: new Date()
  }
  socket.emit('message' , data)
  clearTimeout(typingTimeout)
  socket.emit("stop-feedback", {name: data.name})
  addMessage(true , data)
  messageInput.value = "";
}

socket.on('chat-message' , (data)=>{
  
  addMessage(false , data);

})
socket.on('previous-messages' , (messages)=>{
  messages.forEach((message)=>{
    if(message.sender === name) {

      addMessage(true , {
        name:message.sender,
        message:message.message,
        dateTime:message.createdAt
      })
    } else {
    addMessage(false , {
      name:message.sender,
      message:message.message,
      dateTime:message.createdAt
    })
  }
  })
})


function addMessage(isOwnMessage , data) {
  const item = document.createElement('li')
  item.className = isOwnMessage ? 'message-right' : 'message-left'
  const bubble = document.createElement('p')
  bubble.className = 'message'
  bubble.textContent = data.message
  const meta = document.createElement('span')
  meta.textContent = `${data.name} 🍂 ${moment(data.dateTime).fromNow()}`
  bubble.append(meta)
  item.append(bubble)
  messageContainer.insertBefore(item, messageContainer.lastElementChild)
  scrollToBottom()
}

function scrollToBottom() {
  messageContainer.scrollTo(0, messageContainer.scrollHeight)
}
let typingTimeout;
const typingUsers = new Set();
messageInput.addEventListener('input' , (e)=>{
  socket.emit('feedback' , {
    name: userName.value
  })
  clearTimeout(typingTimeout)
typingTimeout = setTimeout(()=>{
  socket.emit('stop-feedback' , {
    name:userName.value
  })
} , 1000);
})

socket.on('stop-feedback' , (data)=>{
  typingUsers.delete(data.name)
  updateFeedback();
})
socket.on("feedback" , (data)=>{
  typingUsers.add(data.name)
  updateFeedback();
})

function updateFeedback() {
  const feedbackDisplay = document.getElementById('feedback')
  if(typingUsers.size===0) {
    feedbackDisplay.textContent = "";
  }
  else {
  feedbackDisplay.textContent = [...typingUsers].join(',')+' is typing...'
  }
}
const copyBtn = document.getElementById('copy-btn')
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(room)
  } catch {
    window.prompt('Copy this room ID', room)
    return
  }
  copyBtn.innerText = "Copied!"
  setTimeout(()=>{
    copyBtn.innerText='📋 Copy'
  },3000)
})