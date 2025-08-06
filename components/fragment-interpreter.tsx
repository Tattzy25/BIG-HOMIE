import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { ExecutionResultInterpreter } from '@/lib/types'
import { Terminal } from 'lucide-react'
import Image from 'next/image'

function LogsOutput({
  stdout,
  stderr,
}: {
  stdout: string[]
  stderr: string[]
}) {
  if (stdout.length === 0 && stderr.length === 0) return null

  return (
    <div className="w-full h-32 max-h-32 overflow-y-auto flex flex-col items-start justify-start space-y-1 p-4">
      {stdout &&
        stdout.length > 0 &&
        stdout.map((out: string, index: number) => (
          <pre key={index} className="text-xs">
            {out}
          </pre>
        ))}
      {stderr &&
        stderr.length > 0 &&
        stderr.map((err: string, index: number) => (
          <pre key={index} className="text-xs text-red-500">
            {err}
          </pre>
        ))}
    </div>
  )
}

export function FragmentInterpreter({
  result,
}: {
  result: ExecutionResultInterpreter
}) {
  const { cellResults, stdout, stderr, runtimeError } = result

  // The AI-generated code experienced runtime error
  if (runtimeError) {
    const { name, value, traceback } = runtimeError
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <Terminal className="h-4 w-4" />
          <AlertTitle>
            {name}: {value}
          </AlertTitle>
          <AlertDescription className="font-mono whitespace-pre-wrap">
            {traceback}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (cellResults.length > 0) {
    return (
      <div className="flex flex-col h-full">
        {cellResults.map((result, index) => (
          <div key={index} className="w-full flex-1 p-4 flex flex-col items-start justify-start border-b space-y-4">
            {result.png && (
              <Image
                src={`data:image/png;base64,${result.png}`}
                alt="result"
                width={600}
                height={400}
                className="rounded-lg"
              />
            )}
            {result.jpeg && (
              <Image
                src={`data:image/jpeg;base64,${result.jpeg}`}
                alt="result"
                width={600}
                height={400}
                className="rounded-lg"
              />
            )}
            {result.svg && (
              <div
                className="w-full max-w-2xl"
                dangerouslySetInnerHTML={{ __html: result.svg }}
              />
            )}
            {result.html && (
              <iframe
                srcDoc={result.html}
                className="w-full h-96 border rounded-lg"
                sandbox="allow-scripts"
              />
            )}
            {result.text && (
              <pre className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm font-mono overflow-x-auto">
                {result.text}
              </pre>
            )}
            {result.latex && (
              <div className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div dangerouslySetInnerHTML={{ __html: result.latex }} />
              </div>
            )}
            {result.json && (
              <pre className="w-full p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm font-mono overflow-x-auto">
                {JSON.stringify(result.json, null, 2)}
              </pre>
            )}
            {result.pdf && (
              <iframe
                src={`data:application/pdf;base64,${result.pdf}`}
                className="w-full h-96 border rounded-lg"
              />
            )}
          </div>
        ))}
        <LogsOutput stdout={stdout} stderr={stderr} />
      </div>
    )
  }

  // No cell results, but there is stdout or stderr
  if (stdout.length > 0 || stderr.length > 0) {
    return <LogsOutput stdout={stdout} stderr={stderr} />
  }

  return <span>No output or logs</span>
}
