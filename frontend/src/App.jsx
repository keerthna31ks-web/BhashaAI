import { useState, useEffect, useRef } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function createConversation() {
  return {
    id: crypto.randomUUID(),
    title: 'New Chat',
    messages: []
  }
}

function App() {
  const [initialConversation] = useState(
    () => createConversation()
  )

  const [conversations, setConversations] = useState([
    initialConversation
  ])

  const [activeId, setActiveId] = useState(
    initialConversation.id
  )

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [copiedMessageIndex, setCopiedMessageIndex] = useState(null)
  const [menuOpenId, setMenuOpenId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [newTitle, setNewTitle] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Load saved conversations
  useEffect(() => {
    const loadConversations = async () => {
      try {
        const response = await fetch(
          `${API_URL}/conversations`
        )

        if (!response.ok) {
          throw new Error('Failed to load conversations')
        }

        const data = await response.json()

        const savedChats = data.map(chat => ({
          id: chat.id,
          title: chat.title,
          messages: []
        }))

        setConversations(prev => {
          const existingIds = new Set(
            prev.map(chat => chat.id)
          )

          return [
            ...prev,
            ...savedChats.filter(
              chat => !existingIds.has(chat.id)
            )
          ]
        })

      } catch (error) {
        setError('Unable to load saved conversations.')
        console.error(error)
      }
    }

    loadConversations()
  }, [])

  const activeConversation = conversations.find(
    chat => chat.id === activeId
  )

  const messages = activeConversation?.messages || []

  // Automatic scrolling
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    })
  }, [messages, loading])

  // Create new conversation
  const newChat = () => {
    if (loading) return

    const chat = createConversation()

    setConversations(prev => [chat, ...prev])
    setActiveId(chat.id)
    setMessage('')
    setError('')
    setMenuOpenId(null)
    setEditingId(null)
    setNewTitle('')
    setCopiedMessageIndex(null)
    setSidebarOpen(false)
  }

  // Open saved conversation
  const openChat = async (id) => {
    if (loading) return

    setSidebarOpen(false)
    setMenuOpenId(null)

    if (id === activeId) return

    setActiveId(id)
    setMessage('')
    setError('')
    setEditingId(null)
    setNewTitle('')
    setCopiedMessageIndex(null)

    const selectedChat = conversations.find(
      chat => chat.id === id
    )

    // Unsaved new chats do not need database retrieval
    if (selectedChat?.title === 'New Chat' &&
        selectedChat.messages.length === 0) {
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/conversations/${id}/messages`
      )

      if (!response.ok) {
        throw new Error('Failed to load messages')
      }

      const data = await response.json()

      const savedMessages = data.map(msg => ({
        role: msg.role,
        text: msg.content
      }))

      setConversations(prev =>
        prev.map(chat =>
          chat.id === id
            ? { ...chat, messages: savedMessages }
            : chat
        )
      )

    } catch (error) {
      setError('Unable to load this conversation.')
      console.error(error)

    } finally {
      setLoading(false)
    }
  }

  // Rename conversation
  const renameChat = async (id) => {
    if (!newTitle.trim()) return

    try {
      const response = await fetch(
        `${API_URL}/conversations/${id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            title: newTitle.trim()
          })
        }
      )

      if (!response.ok) {
        throw new Error('Failed to rename conversation')
      }

      setConversations(prev =>
        prev.map(chat =>
          chat.id === id
            ? { ...chat, title: newTitle.trim() }
            : chat
        )
      )

      setEditingId(null)
      setMenuOpenId(null)
      setNewTitle('')
      setError('')

    } catch (error) {
      setError('Unable to rename conversation.')
      console.error(error)
    }
  }

  // Delete conversation
  const deleteChat = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this conversation?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/conversations/${id}`,
        {
          method: 'DELETE'
        }
      )

      if (!response.ok) {
        throw new Error('Failed to delete conversation')
      }

      setConversations(prev =>
        prev.filter(chat => chat.id !== id)
      )

      setMenuOpenId(null)
      setError('')

      if (activeId === id) {
        newChat()
      }

    } catch (error) {
      setError('Unable to delete conversation.')
      console.error(error)
    }
  }

  const cancelRename = () => {
    setEditingId(null)
    setMenuOpenId(null)
    setNewTitle('')
  }

  // Copy AI response
  const copyMessage = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMessageIndex(index)

      setTimeout(() => {
        setCopiedMessageIndex(null)
      }, 2000)

    } catch (error) {
      setError('Unable to copy message.')
      console.error(error)
    }
  }

  // Send message
  const sendMessage = async () => {
    if (!message.trim() || loading || !activeId) return

    const userMessage = message.trim()
    const currentId = activeId

    setConversations(prev =>
      prev.map(chat =>
        chat.id === currentId
          ? {
              ...chat,
              title: chat.messages.length === 0
                ? userMessage.slice(0, 30)
                : chat.title,
              messages: [
                ...chat.messages,
                {
                  role: 'user',
                  text: userMessage
                }
              ]
            }
          : chat
      )
    )

    setMessage('')
    setLoading(true)
    setError('')
    setCopiedMessageIndex(null)

    try {
      const response = await fetch(
        `${API_URL}/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: userMessage,
            conversation_id: currentId
          })
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
          .catch(() => ({}))

        throw new Error(
          errorData.detail ||
          `Server error: ${response.status}`
        )
      }

      const data = await response.json()

      setConversations(prev =>
        prev.map(chat =>
          chat.id === currentId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: 'assistant',
                    text: data.reply
                  }
                ]
              }
            : chat
        )
      )

    } catch (error) {
      setError(
        error instanceof TypeError
          ? 'Unable to connect to the server.'
          : error.message || 'Something went wrong.'
      )

      console.error(error)

    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  // Regenerate AI response
  const regenerateResponse = async () => {
    if (loading || !activeId) return

    const currentId = activeId

    setLoading(true)
    setError('')
    setCopiedMessageIndex(null)

    try {
      const response = await fetch(
        `${API_URL}/chat/regenerate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            conversation_id: currentId
          })
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
          .catch(() => ({}))

        throw new Error(
          errorData.detail ||
          'Unable to regenerate response.'
        )
      }

      const data = await response.json()

      // Preserve the original response
      setConversations(prev =>
        prev.map(chat =>
          chat.id === currentId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: 'assistant',
                    text: data.reply
                  }
                ]
              }
            : chat
        )
      )

    } catch (error) {
      setError(error.message)
      console.error(error)

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-800">

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          flex w-72 flex-col bg-slate-900
          text-white shadow-xl
          transition-transform duration-300
          md:relative md:translate-x-0
          ${sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full'}
        `}
      >

        {/* Branding */}
        <div className="flex items-center justify-between border-b border-slate-700 p-5">

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Bhasha<span className="text-blue-400">AI</span>
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Multilingual AI Assistant
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-slate-700 md:hidden"
            aria-label="Close sidebar"
          >
            ✕
          </button>

        </div>

        {/* New Chat */}
        <div className="p-4">

          <button
            onClick={newChat}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium transition hover:bg-blue-700 disabled:opacity-50"
          >
            <span className="text-xl">+</span>
            New Chat
          </button>

        </div>

        {/* Conversation heading */}
        <div className="px-5 pb-3 pt-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
          Conversations
        </div>

        {/* Conversation list */}
        <div className="flex-1 space-y-2 overflow-y-auto px-3">

          {conversations.map(chat => (
            <div key={chat.id}>

              {editingId === chat.id ? (

                <div className="space-y-2 rounded-xl bg-slate-800 p-3">

                  <input
                    autoFocus
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        renameChat(chat.id)
                      }

                      if (e.key === 'Escape') {
                        cancelRename()
                      }
                    }}
                    className="w-full rounded-lg border border-slate-600 bg-slate-700 p-2 text-sm text-white outline-none focus:border-blue-400"
                  />

                  <div className="flex gap-2">

                    <button
                      onClick={() => renameChat(chat.id)}
                      disabled={!newTitle.trim()}
                      className="rounded-lg bg-blue-600 px-3 py-1 text-sm hover:bg-blue-700 disabled:opacity-50"
                    >
                      Save
                    </button>

                    <button
                      onClick={cancelRename}
                      className="rounded-lg bg-slate-600 px-3 py-1 text-sm hover:bg-slate-500"
                    >
                      Cancel
                    </button>

                  </div>

                </div>

              ) : (

                <>
                  <div
                    className={`
                      flex items-center rounded-xl
                      transition-colors
                      ${activeId === chat.id
                        ? 'bg-slate-700 ring-1 ring-blue-400/40'
                        : 'hover:bg-slate-800'}
                    `}
                  >

                    <button
                      onClick={() => openChat(chat.id)}
                      disabled={loading}
                      className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left text-sm"
                    >

                      <span className="shrink-0 text-slate-400">
                        ▤
                      </span>

                      <span className="truncate">
                        {chat.title}
                      </span>

                    </button>

                    <button
                      onClick={() =>
                        setMenuOpenId(
                          menuOpenId === chat.id
                            ? null
                            : chat.id
                        )
                      }
                      disabled={loading}
                      aria-label="Conversation options"
                      className="mr-1 rounded-lg px-3 py-2 text-lg hover:bg-slate-600"
                    >
                      ⋮
                    </button>

                  </div>

                  {/* Conversation options */}
                  {menuOpenId === chat.id && (

                    <div className="ml-5 mt-1 space-y-1 rounded-xl border border-slate-700 bg-slate-800 p-2">

                      <button
                        onClick={() => {
                          setEditingId(chat.id)
                          setNewTitle(chat.title)
                          setMenuOpenId(null)
                        }}
                        className="w-full rounded-lg p-2 text-left text-sm hover:bg-slate-700"
                      >
                        Rename
                      </button>

                      <button
                        onClick={() => deleteChat(chat.id)}
                        className="w-full rounded-lg p-2 text-left text-sm text-red-400 hover:bg-slate-700"
                      >
                        Delete
                      </button>

                    </div>

                  )}
                </>

              )}

            </div>
          ))}

        </div>

        {/* Sidebar footer */}
        <div className="border-t border-slate-700 p-4">

          <div className="rounded-xl bg-slate-800 p-3">

            <p className="text-sm font-medium">
              BhashaAI
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Tamil & English Assistant
            </p>

          </div>

        </div>

      </aside>

      {/* Main chat area */}
      <main className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 md:px-6">

          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="rounded-lg border border-slate-200 p-2 text-xl hover:bg-slate-100 md:hidden"
          >
            ☰
          </button>

          <div>

            <h2 className="text-lg font-semibold">
              BhashaAI Assistant
            </h2>

            <p className="text-xs text-slate-500 md:text-sm">
              Your Tamil and English conversational assistant
            </p>

          </div>

        </header>

        {/* Chat messages */}
        <section className="flex-1 overflow-y-auto px-4 py-6 md:px-6">

          {error && (
            <div className="mx-auto mb-4 max-w-3xl rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {messages.length === 0 ? (

            <div className="flex h-full flex-col items-center justify-center text-center">

              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-600 text-3xl font-bold text-white shadow-lg">
                B
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Welcome to BhashaAI
              </h2>

              <p className="mt-3 text-slate-500">
                வணக்கம்! Start a conversation in Tamil or English.
              </p>

            </div>

          ) : (

            <div className="mx-auto max-w-3xl space-y-6">

              {messages.map((msg, index) => (

                <div
                  key={index}
                  className={`flex ${
                    msg.role === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >

                  <div className="max-w-[90%] md:max-w-[80%]">

                    {/* Message label */}
                    <div
                      className={`mb-2 text-xs font-medium text-slate-500 ${
                        msg.role === 'user'
                          ? 'text-right'
                          : 'text-left'
                      }`}
                    >
                      {msg.role === 'user'
                        ? 'You'
                        : 'BhashaAI'}
                    </div>

                    {/* Message bubble */}
                    <div
                      className={`
                        whitespace-pre-wrap break-words
                        rounded-2xl px-5 py-4
                        text-[15px] leading-relaxed shadow-sm
                        ${msg.role === 'user'
                          ? 'rounded-br-md bg-blue-600 text-white'
                          : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'}
                      `}
                    >
                      {msg.text}
                    </div>

                    {/* AI response actions */}
                    {msg.role === 'assistant' && (

                      <div className="mt-2 flex items-center gap-4">

                        <button
                          onClick={() => copyMessage(msg.text, index)}
                          className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-200 hover:text-blue-600"
                        >
                          {copiedMessageIndex === index
                            ? '✓ Copied'
                            : '⧉ Copy'}
                        </button>

                        {index === messages.length - 1 && (

                          <button
                            onClick={regenerateResponse}
                            disabled={loading}
                            className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-200 hover:text-blue-600 disabled:opacity-50"
                          >
                            ↻ Regenerate
                          </button>

                        )}

                      </div>

                    )}

                  </div>

                </div>

              ))}

              {/* Typing animation */}
              {loading && (

                <div className="flex justify-start">

                  <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-5 py-4 shadow-sm">

                    <div className="mb-2 text-xs text-slate-500">
                      BhashaAI is thinking
                    </div>

                    <div className="flex items-center gap-1.5">

                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500" />

                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:0.15s]" />

                      <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:0.3s]" />

                    </div>

                  </div>

                </div>

              )}

              <div ref={messagesEndRef} />

            </div>

          )}

        </section>

        {/* Message input area */}
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:px-6">

          <div className="mx-auto max-w-3xl">

            <div className="flex items-end gap-3 rounded-2xl border border-slate-300 bg-slate-50 p-2 shadow-sm transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">

              <textarea
                ref={inputRef}
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
                placeholder="Ask BhashaAI in Tamil or English..."
                disabled={loading || !activeId}
                rows={2}
                className="max-h-40 min-h-12 flex-1 resize-y bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-slate-400"
              />

              <button
                onClick={sendMessage}
                disabled={loading || !message.trim() || !activeId}
                className="rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Send
              </button>

            </div>

            <p className="mt-2 text-center text-xs text-slate-400">
              Enter to send · Shift + Enter for a new line
            </p>

          </div>

        </div>

      </main>

    </div>
  )
}

export default App