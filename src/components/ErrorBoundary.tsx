// eslint-disable-next-line @typescript-eslint/no-explicit-any
import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public props: Props;
  public state: State;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Zerelion ErrorBoundary intercepted critical crash:", error, errorInfo);
  }

  private handleReset = () => {
    // Prevent infinite reload loops; do not auto-reload.
    // Just clear local storage and leave UI as-is.
    try {
      localStorage.clear();
    } catch {}
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          backgroundColor: "#0d0f14",
          color: "#fda4af",
          fontFamily: "'JetBrains Mono', monospace",
          padding: "24px",
          textAlign: "center",
          border: "2px solid #ef4444"
        }}>
          <div style={{
            fontSize: "42px",
            marginBottom: "16px"
          }}>⚠️</div>
          <h2 style={{
            fontSize: "20px",
            color: "#ef4444",
            fontWeight: "bold",
            letterSpacing: "0.05em",
            textTransform: "uppercase"
          }}>
            Zerelion v1.0 Error Intercepted
          </h2>
          <p style={{
            color: "#94a3b8",
            fontSize: "14px",
            margin: "12px 0 24px 0",
            maxWidth: "500px",
            lineHeight: "1.6"
          }}>
            A graphics buffer, WebSocket, or state collision occurred. The UI avoided standard black-screen failure. Code logs captured.
          </p>
          <div style={{
            backgroundColor: "#1e1b4b",
            border: "1px solid #ef4444",
            padding: "16px",
            borderRadius: "6px",
            maxWidth: "600px",
            fontSize: "12px",
            textAlign: "left",
            overflowX: "auto",
            marginBottom: "24px",
            color: "#f87171"
          }}>
            <code>{this.state.error?.toString()}</code>
          </div>
          <button
            onClick={this.handleReset}
            style={{
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontWeight: "600",
              padding: "10px 20px",
              borderRadius: "4px",
              cursor: "pointer",
              border: "none",
              transition: "transform 0.1s"
            }}
          >
            Clear Cache (No Auto Reload)
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
