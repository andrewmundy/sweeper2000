export default function TermsOfService() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">Terms of Service</h1>
      <p className="mb-4">
        Welcome to Minesweeper. By using our service, you agree to the following terms:
      </p>
      <ol className="list-decimal list-inside mb-4">
        <li className="mb-2">You must be at least 13 years old to use this service.</li>
        <li className="mb-2">You agree to use this service for personal, non-commercial purposes only.</li>
        <li className="mb-2">You will not attempt to cheat or manipulate the game in any way.</li>
        <li className="mb-2">We reserve the right to terminate your account for any reason, at our discretion.</li>
        <li className="mb-2">We may update these terms at any time without notice.</li>
      </ol>
      <p>
        For any questions regarding these terms, please contact us at support@minesweeper.com.
      </p>
    </div>
  )
}

