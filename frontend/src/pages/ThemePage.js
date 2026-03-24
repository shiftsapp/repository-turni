import React from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sun, Moon } from 'lucide-react';

export default function ThemePage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div data-testid="theme-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight font-[Outfit]" data-testid="theme-title">Tema</h1>
        <p className="text-muted-foreground mt-1">Personalizza l'aspetto dell'applicazione</p>
      </div>

      <Card className="max-w-lg" data-testid="theme-card">
        <CardHeader>
          <CardTitle className="text-lg font-[Outfit]">Modalità Tema</CardTitle>
          <CardDescription>Scegli tra tema scuro e tema chiaro</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <Button
              variant={theme === 'dark' ? 'default' : 'outline'}
              className="flex-1 h-24 flex-col gap-2"
              onClick={() => theme !== 'dark' && toggleTheme()}
              data-testid="theme-dark-btn"
            >
              <Moon className="w-6 h-6" />
              <span className="text-sm font-medium">Scuro</span>
            </Button>
            <Button
              variant={theme === 'light' ? 'default' : 'outline'}
              className="flex-1 h-24 flex-col gap-2"
              onClick={() => theme !== 'light' && toggleTheme()}
              data-testid="theme-light-btn"
            >
              <Sun className="w-6 h-6" />
              <span className="text-sm font-medium">Chiaro</span>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Tema attuale: <span className="font-medium text-foreground">{theme === 'dark' ? 'Scuro' : 'Chiaro'}</span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
