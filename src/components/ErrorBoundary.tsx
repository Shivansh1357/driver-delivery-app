import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { Colors, FontSize, FontWeight, Spacing, BorderRadius, Shadows } from '../lib/constants';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReportBug?: (error: Error, errorInfo?: string) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: string | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showDetails: false };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    this.setState({ errorInfo: errorInfo.componentStack ?? null });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
  };

  handleReportBug = () => {
    const { error, errorInfo } = this.state;
    if (this.props.onReportBug && error) {
      this.props.onReportBug(error, errorInfo ?? undefined);
    } else {
      Alert.alert(
        'Bug Report',
        'Thank you for reporting this issue. Our team has been notified and will investigate.',
        [{ text: 'OK' }],
      );
    }
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      const { error, errorInfo, showDetails } = this.state;

      return (
        <View style={styles.container}>
          <View style={styles.illustrationContainer}>
            <View style={styles.illustrationCircle}>
              <Text style={styles.illustrationIcon}>!</Text>
            </View>
          </View>

          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>
            We hit an unexpected error. You can try again or report this issue to help us fix it.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={this.handleRetry}
              accessibilityRole="button"
              accessibilityLabel="Try again"
            >
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={this.handleReportBug}
              accessibilityRole="button"
              accessibilityLabel="Report bug"
            >
              <Text style={styles.secondaryButtonText}>Report Bug</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={this.toggleDetails}
            style={styles.detailsToggle}
            accessibilityRole="button"
            accessibilityLabel={showDetails ? 'Hide error details' : 'Show error details'}
          >
            <Text style={styles.detailsToggleText}>
              {showDetails ? 'Hide Details' : 'Show Details'}
              {showDetails ? '  \u25B2' : '  \u25BC'}
            </Text>
          </TouchableOpacity>

          {showDetails && (
            <View style={styles.detailsCard}>
              <ScrollView style={styles.detailsScroll} nestedScrollEnabled>
                <Text style={styles.detailsLabel}>Error</Text>
                <Text style={styles.detailsText} selectable>
                  {error?.name}: {error?.message}
                </Text>
                {errorInfo ? (
                  <>
                    <Text style={[styles.detailsLabel, { marginTop: Spacing.md }]}>Component Stack</Text>
                    <Text style={styles.detailsText} selectable>
                      {errorInfo}
                    </Text>
                  </>
                ) : null}
              </ScrollView>
            </View>
          )}
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
    backgroundColor: Colors.background,
  },
  illustrationContainer: {
    marginBottom: Spacing.xxl,
  },
  illustrationCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.error,
  },
  illustrationIcon: {
    fontSize: 36,
    fontWeight: FontWeight.bold,
    color: Colors.error,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  message: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
    lineHeight: 22,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.lg,
    ...Shadows.sm,
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  secondaryButton: {
    backgroundColor: Colors.white,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  detailsToggle: {
    paddingVertical: Spacing.sm,
  },
  detailsToggleText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  detailsCard: {
    marginTop: Spacing.md,
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  detailsScroll: {
    maxHeight: 200,
    padding: Spacing.lg,
  },
  detailsLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  detailsText: {
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 18,
  },
});
